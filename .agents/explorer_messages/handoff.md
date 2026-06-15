# Handoff Report — Explorer Messages

## 1. Observation
I directly observed the structure, behavior, and query logic of the message routing, user state lists, and message schemas in the following files:

- **`backend/models/User.js`** (lines 93-95):
  ```javascript
  blockedUsers:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  acceptedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  ignoredChats:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  ```

- **`backend/models/index.js`** (lines 55-62):
  ```javascript
  const MessageSchema = new mongoose.Schema({
    sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // for DMs
    clan:      { type: mongoose.Schema.Types.ObjectId, ref: 'Clan' }, // for clan chats
    channel:   { type: String, enum: ['global', 'clan', 'dm'], default: 'dm' },
    content:   { type: String, required: true },
    read:      { type: Boolean, default: false },
  }, { timestamps: true });
  ```

- **`backend/routes/messages.js`**:
  - `POST /api/messages` (lines 10-61) — Send message and automatically add recipient to sender's `acceptedChats` and pull from `ignoredChats`.
  - `GET /api/messages/dm/:recipientId` (lines 66-100) — Fetch DM history, conditionally mark incoming messages `read: true` if recipient exists in logged-in user's `acceptedChats`.
  - `GET /api/messages/channels` (lines 129-180) — Retrieve list of chat partners mapping request status:
    ```javascript
    const isAccepted = acceptedList.includes(uId);
    const isIgnored = ignoredList.includes(uId);
    const isBlocked = blockedList.includes(uId);
    const isRequest = !isAccepted && !isIgnored;
    ```
  - `POST /api/messages/block/:userId` (lines 185-210) — Toggle block and pull from `acceptedChats` if blocking.
  - `POST /api/messages/accept/:userId` (lines 215-236) — Accept chat request, add to `acceptedChats`, pull from `ignoredChats`, and mark unread messages as `read: true`.
  - `POST /api/messages/hide/:userId` (lines 239-256) — Hide request, add to `ignoredChats`, and pull from `acceptedChats`.
  - `POST /api/messages/conversation/delete/:userId` (lines 261-284) — Delete DM history and pull user from `acceptedChats`/`ignoredChats`.

- **`backend/mongoose-mock.js`**: Implements offline JSON-based mock database storage (`mock-db.json`) supporting MongoDB operations (`$addToSet`, `$pull`, `$or`, etc.).

---

## 2. Logic Chain
Based on these observations, the system's logic behaves as follows:
1. **First Contact Request State**: When User A sends a message to User B for the first time, A's lists are updated (A accepts B), but B's lists are untouched. For B, User A will have `isAccepted = false` and `isIgnored = false`, which means `isRequest = !isAccepted && !isIgnored` evaluates to `true`.
2. **Conditional Read Marking**: Reading messages via `GET /api/messages/dm/:recipientId` updates `read: true` only if `acceptedChats` contains the partner. Thus, reviewing a request *does not* mark messages as read; they are only marked as read upon calling `POST /api/messages/accept/:userId` or viewing history *after* accepting.
3. **State Mutability**: Sending a message to an ignored user automatically accepts them by pulling from `ignoredChats` and adding to `acceptedChats` inside the send logic of `POST /api/messages`.

---

## 3. Caveats
- Since the offline mock database (`backend/mongoose-mock.js`) reads/writes to a single local file (`mock-db.json`), concurrent integration test execution could trigger file locking or state contamination.
- The test runner *must* run tests sequentially and perform database backups, seeds, and restores around the test suite execution.

---

## 4. Conclusion
The Messages/DM request and read-marking flow is highly deterministic and ready for verification. I have generated a detailed test design covering 24 test cases partitioned into Tiers 1-4 to thoroughly cover features, boundary conditions, cross-feature combinations, and real-world scenarios.

---

## 5. Verification Method
- **Report Location**: The complete test case layout and logic mapping is documented in `/home/noob/Downloads/ARENA-X/.agents/explorer_messages/report.md`.
- **Implementation Validation**: When the implementer constructs the test runner script `backend/tests/integration.js`, run:
  ```bash
  node backend/tests/integration.js
  ```
  Ensure all 24 scenarios defined in the report pass.
