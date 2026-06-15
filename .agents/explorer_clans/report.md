# Integration Test Case Design Report: Clan Leaves & Leadership Transfer

This report provides the specifications and design for the integration testing of the **Clan Leaves** and **Clan Leadership Transfer** modules in the ARENA-X backend system. These tests will be integrated into the standalone test runner (`backend/tests/integration.js`) utilizing Node.js's native `assert` module and modern `fetch` APIs.

---

## 1. Feature Inventory

### Feature 1: Clan Leave (`POST /api/clans/:id/leave`)
*   **Description**: Allows an authenticated user to leave a clan they are currently a member of.
*   **Sub-features**:
    1.  **Normal Member Leave**: A non-leader clan member leaves the clan.
        *   Updates the member's profile (removes clan reference, resets role to `'player'`).
        *   Updates the clan's member list (removes member's `ObjectId`).
    2.  **Sole Member (Leader) Leave & Disband**: The clan leader, who is the only member, leaves the clan.
        *   Disbands and completely deletes the clan document from the database.
        *   Updates the leader's profile (removes clan reference, resets role to `'player'`).
    3.  **Leader Leave Blocked (populated clan)**: The clan leader attempts to leave the clan when other members are still present in the clan.
        *   Operation is rejected with a `400 Bad Request` to prevent orphaned/leaderless clans.
        *   Database state remains unchanged.

### Feature 2: Clan Leadership Transfer (`POST /api/clans/:id/transfer-leadership`)
*   **Description**: Allows the current clan leader to transfer ownership and leader status to another member within the same clan.
*   **Sub-features**:
    1.  **Valid Leadership Transfer**: The authenticated clan leader transfers control to a valid member.
        *   Updates the clan's `leader` field to the target member's ID.
        *   Updates the old leader's role to `'player'`.
        *   Updates the new leader's role to `'clan_leader'`.
    2.  **Authorization Block**: A non-leader (normal member or outsider) attempts to transfer leadership.
        *   Request is rejected with `403 Forbidden`.
    3.  **Self-Transfer Block**: The leader attempts to transfer leadership to themselves.
        *   Request is rejected with `400 Bad Request`.
    4.  **Non-Member Transfer Block**: The leader attempts to transfer leadership to a user who is not a member of the clan.
        *   Request is rejected with `400 Bad Request`.
    5.  **Invalid ID Input Validation**: Missing, empty, or malformed user IDs for `newLeaderId`, or malformed clan IDs.
        *   Request is rejected with `400 Bad Request` or `404 Not Found`.

---

## 2. Equivalence Partitioning & Boundary Conditions

To achieve robust test coverage, input parameters and database states are partitioned into the following equivalence classes:

### Input Parameters Equivalence Classes

| Target Parameter | Valid Class | Invalid Class |
| :--- | :--- | :--- |
| **Clan ID (`:id`)** | • Correct Format & Exists | • Malformed format (not 24-char hex)<br>• Correct format but non-existent |
| **New Leader ID (`newLeaderId`)** | • Correct Format & Exists | • Malformed format (not 24-char hex)<br>• Correct format but non-existent<br>• Missing/Empty value |

### System & Database State Equivalence Classes

| State Field / Scenario | Valid State (Allowed) | Invalid/Edge State (Blocked) |
| :--- | :--- | :--- |
| **Requester Membership** | • Requester is in the clan's `members` array | • Requester is not in the clan's `members` array |
| **Requester Role** | • Requester is the clan leader (for Transfer)<br>• Requester is a normal member (for Leave) | • Requester is not the clan leader (for Transfer)<br>• Requester is the clan leader with other members (for Leave) |
| **Target Member Status** | • Target user is in the clan's `members` array (for Transfer) | • Target user is NOT in the clan's `members` array (for Transfer)<br>• Target user is the leader itself (self-transfer) |
| **Clan Size (Leave only)** | • Member count = 1 (Sole Leader)<br>• Member count > 1 (Normal Member) | • Member count > 1 (Leader leaving) |

---

## 3. Integration Test Cases (Tiers 1-4)

### Tier 1: Feature Coverage (Happy Path)

#### Test 1.1: Normal Member Leave Clan Successfully
*   **Setup**: Clan $C_1$ exists with Leader $L_1$ and Member $M_1$.
*   **Request**: `POST /api/clans/C_1_ID/leave` authenticated as $M_1$.
*   **Expected Response**: `200 OK`, `success: true`, `message: "Successfully left the clan"`.
*   **Database Assertions**:
    *   `Clan.findById(C_1_ID)`: `.members` array does NOT contain $M_1$.
    *   `User.findById(M_1)`: `.clan` is `null`, `.role` is `'player'`.

#### Test 1.2: Sole Member (Leader) Leaves Clan & Disbands
*   **Setup**: Clan $C_2$ exists with Leader $L_2$ as the ONLY member.
*   **Request**: `POST /api/clans/C_2_ID/leave` authenticated as $L_2$.
*   **Expected Response**: `200 OK`, `success: true`, `message: "You were the last member. Clan disbanded successfully."`.
*   **Database Assertions**:
    *   `Clan.findById(C_2_ID)` returns `null` (document deleted).
    *   `User.findById(L_2)`: `.clan` is `null`, `.role` is `'player'`.

#### Test 1.3: Successful Leadership Transfer
*   **Setup**: Clan $C_3$ exists with Leader $L_3$ and Member $M_3$.
*   **Request**: `POST /api/clans/C_3_ID/transfer-leadership` authenticated as $L_3$ with body `{ "newLeaderId": "M_3_ID" }`.
*   **Expected Response**: `200 OK`, `success: true`, `message: "Leadership transferred successfully"`.
*   **Database Assertions**:
    *   `Clan.findById(C_3_ID)`: `.leader` is `M_3_ID`.
    *   `User.findById(L_3)`: `.role` is `'player'`.
    *   `User.findById(M_3)`: `.role` is `'clan_leader'`.

---

### Tier 2: Boundary & Corner Cases

#### Test 2.1: Clan Leave - Malformed Clan ID
*   **Setup**: Authenticated User $U_1$.
*   **Request**: `POST /api/clans/invalid123/leave` authenticated as $U_1$.
*   **Expected Response**: `404 Not Found`, `success: false`, `message: "Clan not found"`.
*   **Database Assertions**: No database changes.

#### Test 2.2: Clan Leave - Non-existent Clan ID
*   **Setup**: Authenticated User $U_1$. A valid 24-character hexadecimal ID representing a non-existent clan is used.
*   **Request**: `POST /api/clans/507f1f77bcf86cd799439011/leave` authenticated as $U_1$.
*   **Expected Response**: `404 Not Found`, `success: false`, `message: "Clan not found"`.
*   **Database Assertions**: No database changes.

#### Test 2.3: Clan Leave - User is Not a Member of the Clan
*   **Setup**: Clan $C_1$ exists. User $U_2$ is NOT a member of $C_1$.
*   **Request**: `POST /api/clans/C_1_ID/leave` authenticated as $U_2$.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "You are not a member of this clan"`.
*   **Database Assertions**: Clan $C_1$ members list and User $U_2$ properties remain unchanged.

#### Test 2.4: Clan Leave - Leader Leaves with Other Members Present (Blocked)
*   **Setup**: Clan $C_1$ has Leader $L_1$ and Member $M_1$.
*   **Request**: `POST /api/clans/C_1_ID/leave` authenticated as $L_1$.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "As the clan leader, you cannot leave the clan. You must transfer leadership to another member first."`.
*   **Database Assertions**: No changes to Clan $C_1$ or User $L_1$.

#### Test 2.5: Leadership Transfer - Malformed Clan ID
*   **Setup**: Authenticated Leader $L_1$, Member $M_1$.
*   **Request**: `POST /api/clans/invalid123/transfer-leadership` authenticated as $L_1$ with body `{ "newLeaderId": "M_1_ID" }`.
*   **Expected Response**: `404 Not Found`, `success: false`, `message: "Clan not found"`.

#### Test 2.6: Leadership Transfer - Non-existent Clan ID
*   **Setup**: Authenticated Leader $L_1$, Member $M_1$.
*   **Request**: `POST /api/clans/507f1f77bcf86cd799439011/transfer-leadership` authenticated as $L_1$ with body `{ "newLeaderId": "M_1_ID" }`.
*   **Expected Response**: `404 Not Found`, `success: false`, `message: "Clan not found"`.

#### Test 2.7: Leadership Transfer - Non-leader Attempts Transfer
*   **Setup**: Clan $C_1$ has Leader $L_1$ and Member $M_1$.
*   **Request**: `POST /api/clans/C_1_ID/transfer-leadership` authenticated as $M_1$ (or an external User $U_3$) with body `{ "newLeaderId": "M_1_ID" }`.
*   **Expected Response**: `403 Forbidden`, `success: false`, `message: "Not authorized: Only the clan leader can transfer leadership"`.
*   **Database Assertions**: Clan $C_1$ leader field remains $L_1$.

#### Test 2.8: Leadership Transfer - Missing target Leader ID in Body
*   **Setup**: Clan $C_1$ has Leader $L_1$.
*   **Request**: `POST /api/clans/C_1_ID/transfer-leadership` authenticated as $L_1$ with body `{}`.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "Please provide a valid new leader ID"`.

#### Test 2.9: Leadership Transfer - Malformed Target Leader ID
*   **Setup**: Clan $C_1$ has Leader $L_1$.
*   **Request**: `POST /api/clans/C_1_ID/transfer-leadership` authenticated as $L_1$ with body `{ "newLeaderId": "invalid_id" }`.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "Please provide a valid new leader ID"`.

#### Test 2.10: Leadership Transfer - Self Transfer Attempt
*   **Setup**: Clan $C_1$ has Leader $L_1$.
*   **Request**: `POST /api/clans/C_1_ID/transfer-leadership` authenticated as $L_1$ with body `{ "newLeaderId": "L_1_ID" }`.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "You are already the leader"`.
*   **Database Assertions**: Clan $C_1$ leader field remains $L_1$. User $L_1$ role remains `'clan_leader'`.

#### Test 2.11: Leadership Transfer - Target User is Not a Member of the Clan
*   **Setup**: Clan $C_1$ has Leader $L_1$. User $U_2$ is NOT a member of $C_1$.
*   **Request**: `POST /api/clans/C_1_ID/transfer-leadership` authenticated as $L_1$ with body `{ "newLeaderId": "U_2_ID" }`.
*   **Expected Response**: `400 Bad Request`, `success: false`, `message: "The target user is not a member of this clan"`.
*   **Database Assertions**: Clan $C_1$ leader remains $L_1$. User roles remain unchanged.

---

### Tier 3: Cross-Feature Combinations

#### Test 3.1: Join Clan then Leave Clan
*   **Steps**:
    1.  User $U_4$ sends join request: `POST /api/clans/C_1_ID/join` (Happy path).
    2.  Verify: User $U_4$ is added to $C_1$ members, `User.clan` is updated.
    3.  User $U_4$ leaves clan: `POST /api/clans/C_1_ID/leave`.
    4.  Verify: User $U_4$ is removed, role is `'player'`, and `clan` is `null`.

#### Test 3.2: Transfer Leadership then Leave Clan
*   **Steps**:
    1.  Leader $L_1$ transfers leadership to $M_1$: `POST /api/clans/C_1_ID/transfer-leadership` with body `{ "newLeaderId": "M_1_ID" }`.
    2.  Verify: $M_1$ is leader, role `'clan_leader'`. $L_1$ is role `'player'`.
    3.  Old Leader $L_1$ leaves clan: `POST /api/clans/C_1_ID/leave`.
    4.  Verify: $L_1$ successfully leaves ($L_1$'s `clan` is `null`). Clan $C_1$ remains active with only $M_1$ as leader and member.

#### Test 3.3: Kick Member then Member Leave Attempt
*   **Steps**:
    1.  Leader $L_1$ kicks member $M_1$: `POST /api/clans/C_1_ID/kick/M_1_ID`.
    2.  Verify: $M_1$ is kicked (clan membership removed, role is `'player'`, `clan` is `null`).
    3.  $M_1$ attempts to leave clan: `POST /api/clans/C_1_ID/leave`.
    4.  Verify response: `400 Bad Request`, `success: false`, `message: "You are not a member of this clan"`.

#### Test 3.4: Disband Clan then Member Leave/Transfer Attempt
*   **Steps**:
    1.  Leader $L_1$ disbands clan: `DELETE /api/clans/C_1_ID`.
    2.  Verify: Clan $C_1$ is deleted, all members updated to `clan: null`, `role: 'player'`.
    3.  Former member $M_1$ attempts to leave: `POST /api/clans/C_1_ID/leave`.
    4.  Verify response: `404 Not Found`, `success: false`, `message: "Clan not found"`.

---

### Tier 4: Real-World Application Scenarios

#### Test 4.1: Succession Planning and Resignation
*   **Scenario**: Leader $L$ wants to resign from Clan $C$ which also contains Member $M$.
*   **Steps**:
    1.  $L$ attempts to leave: `POST /api/clans/C_ID/leave`.
    2.  Assertion 1: API returns `400 Bad Request` (cannot leave without transfer).
    3.  $L$ transfers leadership to $M$: `POST /api/clans/C_ID/transfer-leadership` with `{ "newLeaderId": "M_ID" }`.
    4.  Assertion 2: API returns `200 OK`. Clan leader is now $M$. $L$'s role is `'player'`.
    5.  $L$ attempts to leave: `POST /api/clans/C_ID/leave`.
    6.  Assertion 3: API returns `200 OK`. $L$ successfully leaves (clan is `null`). Clan $C$ stays alive with $M$ as the leader.

#### Test 4.2: Solo Creator Lifecycle
*   **Scenario**: Player $P_1$ creates a clan, operates solo, and eventually decides to disband it to join another clan.
*   **Steps**:
    1.  $P_1$ creates Clan $C_{solo}$: `POST /api/clans`.
        *   Verify: Clan created, $P_1$ is leader, members list size = 1.
    2.  $P_1$ leaves Clan $C_{solo}$: `POST /api/clans/C_solo_ID/leave`.
        *   Verify: API returns `200 OK` (disband message). $C_{solo}$ document is deleted. $P_1$ role is `'player'`, `clan` is `null`.
    3.  $P_1$ joins another Clan $C_{other}$: `POST /api/clans/C_other_ID/join`.
        *   Verify: API returns `200 OK`. $P_1$ is a member of $C_{other}$, role remains `'player'`.

---

## 4. Specific Assertions & Database Validations

To guarantee total compliance, the integration test runner must verify the following exact schema properties and values in the database after operations.

### User Role and Clan Associations
*   **Leader Role**: The user designated as `Clan.leader` **must** have their `User.role` strictly set to `'clan_leader'`.
*   **Member Role**: A normal member of a clan **must** have their `User.role` set to `'player'` (or other user tier like `'host'`, but never `'clan_leader'`).
*   **Clan Reference (`User.clan`)**: 
    *   If a user is in a clan, `User.clan` must exactly equal the `Clan._id` ObjectId.
    *   If a user leaves or is kicked, `User.clan` must be set to `null` (not deleted/undefined).

### Database Assertions Cheat-Sheet

| Action / Endpoint | Database Field | Verification Command (Mongoose) | Expected Value |
| :--- | :--- | :--- | :--- |
| **Normal Leave** | `User.clan`<br>`User.role`<br>`Clan.members` | `User.findById(userId)`<br>`User.findById(userId)`<br>`Clan.findById(clanId)` | `null`<br>`'player'`<br>Does not contain `userId` |
| **Sole Leader Leave** | `Clan`<br>`User.clan`<br>`User.role` | `Clan.findById(clanId)`<br>`User.findById(userId)`<br>`User.findById(userId)` | `null`<br>`null`<br>`'player'` |
| **Leader Transfer** | `Clan.leader`<br>`OldLeader.role`<br>`NewLeader.role` | `Clan.findById(clanId)`<br>`User.findById(oldId)`<br>`User.findById(newId)` | `newLeaderId`<br>`'player'`<br>`'clan_leader'` |
| **Admin Disband** | `Clan`<br>`AllMembers.clan`<br>`AllMembers.role` | `Clan.findById(clanId)`<br>`User.find({ clan: clanId })`<br>`User.find({ clan: clanId })` | `null`<br>Empty array<br>Empty array (all reset to `'player'`) |
