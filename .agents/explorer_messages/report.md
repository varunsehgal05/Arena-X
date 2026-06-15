# Messages / DM Persistence & Chat Request Flow Integration Test Design

This report contains a read-only investigation and integration test design for the message persistence, first-time contact request, and read status marking flows in the ARENA-X backend.

---

## 1. Feature Inventory

The messaging and direct message (DM) request system is implemented in `backend/routes/messages.js` with database support from `backend/models/User.js` and `backend/models/index.js` (Message schema).

Below is the inventory of all relevant endpoints and their operational behaviors:

### A. Send a Message (`POST /api/messages`)
* **Access**: Private (authenticated user)
- **Input Parameters (Request Body)**:
  - `recipientId` (String/ObjectId): The target user ID. (Required for DMs)
  - `clanId` (String/ObjectId): The target clan ID. (Required for clan messages)
  - `channel` (String): `'dm'` or `'clan'`. Defaults to `'dm'`.
  - `content` (String): The text content of the message. (Required)
- **Core Operations**:
  - Validates `content` exists; returns `400` if empty.
  - If `recipientId` is provided and channel is not `'clan'`:
    - Checks if either user has blocked the other. If sender blocked recipient, returns `400` (`"You have blocked this user"`). If recipient blocked sender, returns `400` (`"This user has blocked you"`).
    - Automatically updates the sender's user document: adds `recipientId` to `acceptedChats` (via `$addToSet`) and removes `recipientId` from `ignoredChats` (via `$pull`).
  - Creates the new `Message` document in the database (`read` field defaults to `false`).
  - Populates the `sender` and `recipient` objects with `name`, `tag`, and `avatar`.
- **Response**: `201 Created` with the populated message object under `{ success: true, data: message }`.

### B. Get DM Chat History (`GET /api/messages/dm/:recipientId`)
* **Access**: Private (authenticated user)
- **Input Parameters (URL Params)**:
  - `recipientId` (String/ObjectId): The partner user ID.
- **Core Operations**:
  - Finds all messages where channel is `'dm'` and `(sender = req.user._id AND recipient = recipientId) OR (sender = recipientId AND recipient = req.user._id)`.
  - Sorts messages chronologically by `createdAt` ascending.
  - **Read Marking**: Checks the logged-in user's `acceptedChats` array. If the partner's `recipientId` is in this array, updates all unread messages from `recipientId` to `req.user._id` to `read: true`. If not accepted, messages remain unread (`read: false`).
- **Response**: `200 OK` with JSON containing `{ success: true, count, data: [messages] }`.

### C. Get Chat Channels / Partners (`GET /api/messages/channels`)
* **Access**: Private (authenticated user)
- **Core Operations**:
  - Fetches all DMs involving the logged-in user (as sender or recipient), sorted by `createdAt` descending.
  - Compiles a set of distinct chat partner user IDs.
  - Queries user profiles for those partners, selecting `name`, `tag`, `avatar`, `level`, and `rank`.
  - Determines the request flow state for each partner by mapping them with calculated boolean properties:
    - `isAccepted`: Partner is in logged-in user's `acceptedChats`.
    - `isIgnored`: Partner is in logged-in user's `ignoredChats`.
    - `isBlocked`: Partner is in logged-in user's `blockedUsers`.
    - `isRequest`: `!isAccepted && !isIgnored`.
- **Response**: `200 OK` with JSON containing `{ success: true, data: [partners] }`.

### D. Accept Chat Request (`POST /api/messages/accept/:userId`)
* **Access**: Private (authenticated user)
- **Input Parameters (URL Params)**:
  - `userId` (String/ObjectId): The requester's user ID.
- **Core Operations**:
  - Adds `userId` to the logged-in user's `acceptedChats` list.
  - Removes `userId` from the logged-in user's `ignoredChats` list.
  - Updates all unread messages sent by `userId` to the logged-in user (`sender: userId, recipient: req.user._id, read: false`) to `read: true`.
- **Response**: `200 OK` with JSON `{ success: true, message: 'Chat request accepted' }`.

### E. Hide/Ignore Chat Request (`POST /api/messages/hide/:userId`)
* **Access**: Private (authenticated user)
- **Input Parameters (URL Params)**:
  - `userId` (String/ObjectId): The requester's user ID.
- **Core Operations**:
  - Adds `userId` to the logged-in user's `ignoredChats` list.
  - Removes `userId` from the logged-in user's `acceptedChats` list.
  - *Does NOT* mark messages as read.
- **Response**: `200 OK` with JSON `{ success: true, message: 'Chat request hidden' }`.

### F. Toggle Block User (`POST /api/messages/block/:userId`)
* **Access**: Private (authenticated user)
- **Input Parameters (URL Params)**:
  - `userId` (String/ObjectId): The target user ID.
- **Core Operations**:
  - Checks if `userId` is in the logged-in user's `blockedUsers` list.
  - If already blocked: removes `userId` from `blockedUsers` (unblocks).
  - If not blocked: adds `userId` to `blockedUsers` and removes `userId` from `acceptedChats`.
- **Response**: `200 OK` with JSON `{ success: true, message, isBlocked }`.

### G. Delete Conversation (`POST /api/messages/conversation/delete/:userId`)
* **Access**: Private (authenticated user)
- **Input Parameters (URL Params)**:
  - `userId` (String/ObjectId): The partner user ID.
- **Core Operations**:
  - Deletes all DM messages between the logged-in user and `userId`.
  - Removes `userId` from the logged-in user's `acceptedChats` and `ignoredChats` arrays.
- **Response**: `200 OK` with JSON `{ success: true, message: 'Conversation deleted' }`.

---

## 2. Specific Logic & Flow Details

### A. How `isRequest`, `isAccepted`, and `isIgnored` are Computed
When fetching channels (`GET /api/messages/channels`), the backend fetches the logged-in user's configuration:
* `acceptedList = me.acceptedChats`
* `ignoredList = me.ignoredChats`
* `blockedList = me.blockedUsers`

For each distinct chat partner `u`, the boolean fields are computed as:
1. **`isAccepted`**: `true` if `acceptedList` contains `u._id.toString()`; otherwise `false`.
2. **`isIgnored`**: `true` if `ignoredList` contains `u._id.toString()`; otherwise `false`.
3. **`isBlocked`**: `true` if `blockedList` contains `u._id.toString()`; otherwise `false`.
4. **`isRequest`**: `!isAccepted && !isIgnored`. (A partner is a pending request if the logged-in user has neither accepted nor ignored/hidden them yet).

### B. Mutability Rules of User Lists
When users interact with messages, their state lists are modified according to the following rules:
* **User A sends a DM to User B for the first time**:
  - User A's user document is updated: User B is added to A's `acceptedChats` and removed from A's `ignoredChats`.
  - User B's user document is **not changed**. User A is not in B's `acceptedChats` or `ignoredChats`.
  - Therefore, for B, A has `isRequest: true`. For A, B has `isRequest: false` (since B is in A's `acceptedChats`).
* **User B accepts User A**:
  - User B's user document is updated: User A is added to B's `acceptedChats` and removed from B's `ignoredChats`.
* **User B hides User A**:
  - User B's user document is updated: User A is added to B's `ignoredChats` and removed from B's `acceptedChats`.
* **User B blocks User A**:
  - User B's user document is updated: User A is added to B's `blockedUsers` and removed from B's `acceptedChats`.
* **User B deletes conversation with User A**:
  - User B's user document is updated: User A is removed from B's `acceptedChats` and B's `ignoredChats`.

### C. Message Read Status Marking (`read: true`)
A message document's `read` status is default initialized to `false` upon creation. It is only changed to `true` under these specific operations:
1. **Upon Acceptance (`POST /api/messages/accept/:userId`)**:
   Updates all unread messages received from `userId` (`sender: userId, recipient: req.user._id, read: false`) to `read: true`.
2. **Upon Chat History Load (`GET /api/messages/dm/:recipientId`)**:
   If the requesting user has already accepted the sender (i.e. `me.acceptedChats` contains `recipientId`), updates all unread messages received from `recipientId` to `read: true`.
   *Critical Edge Case*: If `acceptedChats` does not contain `recipientId`, the update query is skipped, meaning messages retrieved during a request review remain `read: false`.

---

## 3. Equivalence Partitioning & Boundary Conditions

### A. Inputs Partitioning

| Parameter | Equivalence Classes (Valid) | Equivalence Classes (Invalid / Boundary) |
|---|---|---|
| **`recipientId`** | • Existing active User ID | • Non-existent User ID (returns `404`) <br> • Invalid format ObjectId (returns CastError) <br> • Empty/missing in DMs (returns validation error) |
| **`content`** | • Normal string <br> • Strings containing special characters/emojis | • Empty string `""` (returns `400`) <br> • Undefined/null (returns `400`) <br> • Extremely long string (performance boundary) |
| **`channel`** | • `'dm'` <br> • `'clan'` | • `'global'` (no recipient check, depends on server routing) <br> • Arbitrary string (falls back to defaults or errors depending on schema validation) |
| **Block Status** | • Neither user blocked | • Sender has blocked recipient (returns `400`) <br> • Recipient has blocked sender (returns `400`) <br> • Mutually blocked |
| **Chat Request Status** | • Partner is accepted <br> • Partner is hidden/ignored | • Partner is pending request (`!isAccepted && !isIgnored`) <br> • Partner is blocked |

---

## 4. Integration Test Design (Tiers 1-4)

The integration test suite in `backend/tests/integration.js` will run in `MOCK_DB=true` mode.
* **Test Isolation Strategy**: Before each test, the mock database file `backend/mock-db.json` is reset with seeded users (User A, User B, User C, Admin) to ensure independent test executions.

### Tier 1: Feature Coverage (Happy Paths)
These tests ensure that every endpoint performs its primary function successfully under normal circumstances.

1. **Test 1.1: Send DM successfully**
   - **Pre-conditions**: User A and User B exist, no prior messages or relations.
   - **Request**: User A sends `POST /api/messages` to User B with content `"Hello B"`.
   - **Expectations**: Status `201`. Response body contains the message with `sender: A`, `recipient: B`, `content: "Hello B"`, and `read: false`.
   - **DB Check**: User A's `acceptedChats` contains User B.

2. **Test 1.2: Get DM history successfully**
   - **Pre-conditions**: Message from User A to User B exists. User B has accepted User A.
   - **Request**: User B calls `GET /api/messages/dm/UserA_ID`.
   - **Expectations**: Status `200`. Response body contains the message list with length 1.
   - **DB Check**: Message `read` field is updated to `true`.

3. **Test 1.3: Get channels list successfully**
   - **Pre-conditions**: User A sent a message to User B.
   - **Request**: User B calls `GET /api/messages/channels`.
   - **Expectations**: Status `200`. User A is listed in B's channels with `isRequest: true`, `isAccepted: false`, `isIgnored: false`.

4. **Test 1.4: Accept chat request**
   - **Pre-conditions**: User A sent User B a message. User B has not accepted yet.
   - **Request**: User B calls `POST /api/messages/accept/UserA_ID`.
   - **Expectations**: Status `200` with success message.
   - **DB Check**: User B's `acceptedChats` contains User A. Message `read` is `true`.

5. **Test 1.5: Hide chat request**
   - **Pre-conditions**: User A sent User B a message. User B has not accepted yet.
   - **Request**: User B calls `POST /api/messages/hide/UserA_ID`.
   - **Expectations**: Status `200` with success message.
   - **DB Check**: User B's `ignoredChats` contains User A. Message `read` remains `false`.

6. **Test 1.6: Block user**
   - **Pre-conditions**: User A and User B exist.
   - **Request**: User A calls `POST /api/messages/block/UserB_ID`.
   - **Expectations**: Status `200` with `{ isBlocked: true }`.
   - **DB Check**: User A's `blockedUsers` contains User B.

7. **Test 1.7: Unblock user**
   - **Pre-conditions**: User A has User B in their `blockedUsers`.
   - **Request**: User A calls `POST /api/messages/block/UserB_ID` again.
   - **Expectations**: Status `200` with `{ isBlocked: false }`.
   - **DB Check**: User A's `blockedUsers` does not contain User B.

8. **Test 1.8: Delete conversation**
   - **Pre-conditions**: Message history exists between User A and User B. User B has accepted User A.
   - **Request**: User B calls `POST /api/messages/conversation/delete/UserA_ID`.
   - **Expectations**: Status `200` with success message.
   - **DB Check**: All DMs between A and B are deleted from DB. User B's `acceptedChats` does not contain User A.

---

### Tier 2: Boundary & Corner Cases
These tests check robustness, validation checks, and state machine edge behaviors.

9. **Test 2.1: Send DM with empty content**
   - **Pre-conditions**: Users exist.
   - **Request**: User A calls `POST /api/messages` with content `""` or `null`.
   - **Expectations**: Status `400`. Response contains `{ success: false, message: 'Message content is required' }`.

10. **Test 2.2: Send DM to non-existent recipient**
    - **Pre-conditions**: Sender exists. Recipient ID is a valid ObjectId but not in DB.
    - **Request**: User A calls `POST /api/messages` to `60b7e0000000000000000099`.
    - **Expectations**: Status `404`. Response contains `{ success: false, message: 'Recipient not found' }`.

11. **Test 2.3: Send DM to a user blocked by the sender**
    - **Pre-conditions**: User A has blocked User B.
    - **Request**: User A tries to send a DM to User B.
    - **Expectations**: Status `400`. Response contains `{ success: false, message: 'You have blocked this user' }`.

12. **Test 2.4: Send DM to a user who blocked the sender**
    - **Pre-conditions**: User B has blocked User A.
    - **Request**: User A tries to send a DM to User B.
    - **Expectations**: Status `400`. Response contains `{ success: false, message: 'This user has blocked you' }`.

13. **Test 2.5: Double Accept chat request**
    - **Pre-conditions**: User B has already accepted User A.
    - **Request**: User B calls `POST /api/messages/accept/UserA_ID` again.
    - **Expectations**: Status `200`. No duplicate entries in User B's `acceptedChats`.

14. **Test 2.6: Double Hide chat request**
    - **Pre-conditions**: User B has already hidden User A.
    - **Request**: User B calls `POST /api/messages/hide/UserA_ID` again.
    - **Expectations**: Status `200`. No duplicate entries in User B's `ignoredChats`.

15. **Test 2.7: Accept request for a blocked user**
    - **Pre-conditions**: User A is blocked by User B.
    - **Request**: User B calls `POST /api/messages/accept/UserA_ID`.
    - **Expectations**: Status `200` (Mongoose adds User A to `acceptedChats`, but User B should still have User A blocked unless block state takes priority).
    - *Note*: Blocking User A automatically pulls them from `acceptedChats`. If they are accepted while blocked, they appear in both. Test if this is allowed or if blocking should be checked.

16. **Test 2.8: Delete conversation with no history**
    - **Pre-conditions**: User A and User B exist, no DMs between them.
    - **Request**: User A calls `POST /api/messages/conversation/delete/UserB_ID`.
    - **Expectations**: Status `200`. Response reports conversation deleted successfully.

---

### Tier 3: Cross-Feature Combinations
These tests verify interactions between different endpoints and persistent states.

17. **Test 3.1: Read status during request view**
    - **Pre-conditions**: User A sends a DM to User B. B has not accepted A yet.
    - **Request**: User B calls `GET /api/messages/dm/UserA_ID` (to view history).
    - **Expectations**: Status `200`. Message is returned.
    - **DB Check**: The message's `read` property is still `false` (since B has not accepted A).

18. **Test 3.2: Read status after acceptance**
    - **Pre-conditions**: User A sends a DM to User B. B has not accepted A yet.
    - **Request**: User B calls `POST /api/messages/accept/UserA_ID` and then B calls `GET /api/messages/dm/UserA_ID`.
    - **Expectations**: Both requests return status `200`.
    - **DB Check**: All messages sent from A to B are now `read: true`.

19. **Test 3.3: Sending a message to an ignored user automatically accepts them**
    - **Pre-conditions**: User B has ignored User A (`ignoredChats` has A).
    - **Request**: User B sends a message to User A (`POST /api/messages`).
    - **Expectations**: Status `201` (creation success).
    - **DB Check**: User B's `acceptedChats` now contains User A, and `ignoredChats` no longer contains User A.

20. **Test 3.4: Blocking a user pulls them from accepted chats**
    - **Pre-conditions**: User B has accepted User A (`acceptedChats` has A).
    - **Request**: User B blocks User A (`POST /api/messages/block/UserA_ID`).
    - **Expectations**: Status `200` with `{ isBlocked: true }`.
    - **DB Check**: User B's `acceptedChats` does not contain User A. User B's `blockedUsers` contains User A.

21. **Test 3.5: Deleting conversation pulls user from accepted and ignored lists**
    - **Pre-conditions**: User B has accepted User A.
    - **Request**: User B deletes conversation with User A.
    - **Expectations**: Status `200`.
    - **DB Check**: User B's `acceptedChats` no longer contains User A.

---

### Tier 4: Real-World Application Scenarios
These tests check complex multi-user workflows mirroring user behaviors.

22. **Test 4.1: First-time Contact Request & Acceptance Flow**
    - **Scenario**:
      1. User A registers, logs in, and sends a DM to User B (whom they searched).
      2. User B logs in, calls `GET /api/messages/channels` and sees User A in channels with `isRequest: true`.
      3. User B calls `GET /api/messages/dm/UserA_ID` to read the message. Verify message is read-flag `false`.
      4. User B accepts the request via `POST /api/messages/accept/UserA_ID`.
      5. User B calls `GET /api/messages/dm/UserA_ID` again. Verify message read-flag is now `true`.
      6. User B replies to User A by sending a DM.
      7. User A receives the reply. Since A already has B in their `acceptedChats` (from step 1), A calls `GET /api/messages/dm/UserB_ID`, and the reply is immediately marked as `read: true`.

23. **Test 4.2: First-time Contact Request & Hide Flow**
    - **Scenario**:
      1. User A sends a DM to User B.
      2. User B retrieves channels, sees User A under request.
      3. User B clicks "Hide" (`POST /api/messages/hide/UserA_ID`).
      4. User B retrieves channels. User A now has `isRequest: false`, `isAccepted: false`, and `isIgnored: true`.
      5. User B retrieves DM history. The message from User A remains `read: false`.
      6. User A sends another message to User B.
      7. User B retrieves channels again. Because User B already ignored User A, User A's channel details remain `isIgnored: true` (ignored state is persistent).

24. **Test 4.3: Spam & Block Workflow**
    - **Scenario**:
      1. User A and User B have an active accepted chat.
      2. User A starts sending multiple messages (e.g. 5 spam messages).
      3. User B views history (all 5 messages are marked `read: true`).
      4. User B blocks User A.
      5. User A tries to send another message and receives `400` ("You have blocked this user" or "This user has blocked you").
      6. User B deletes the conversation history.
      7. User B calls `GET /api/messages/channels`. User A is listed with `isBlocked: true`, but has no active message history.
      8. User B unblocks User A. User A is no longer in `blockedUsers`. User B retrieves channels and User A is no longer in channels (since all messages were deleted and no links remain).
