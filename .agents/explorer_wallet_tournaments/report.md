# Wallet Deposits (Mock) & Tournaments Integration Test Design Report

This report outlines the feature inventories, input equivalence classes, boundary conditions, and test suites (Tiers 1–4) designed for the **Mock Wallet** (deposit/withdraw) and **Tournament** systems of the ARENA X platform. It covers the database verification strategies against MongoDB/mock-db and details input validation integrity bugs.

---

## 1. Feature Inventory

### A. Mock Wallet System
The mock wallet system tracks user balances and handles mock fund deposits and withdrawals.
1. **GET `/api/users/wallet`**: Returns the user's current `walletBalance` and a list of the last 50 transactions sorted by `createdAt` descending.
2. **GET `/api/users/wallet/transactions`**: Returns the same list of transactions and balance.
3. **POST `/api/users/wallet/deposit` (Mock Deposit)**:
   - Access: Private (authenticated user).
   - Request Body: `{ "amount": <number> }`
   - Validation: `amount` must be present and `amount > 0`.
   - Behavior: Adds `amount` to `user.walletBalance`, saves user, and creates a `'credit'` type transaction with status `'completed'` and description `'Deposited funds via Gateway'`.
4. **POST `/api/users/wallet/withdraw` (Mock Withdraw)**:
   - Access: Private (authenticated user).
   - Request Body: `{ "amount": <number>, "description": <optional_string> }`
   - Validation: `amount` must be present, `amount > 0`, and the user's `walletBalance >= amount`.
   - Behavior: Subtracts `amount` from `user.walletBalance`, saves user, and logs a `'debit'` type transaction with status `'completed'`.

### B. Tournament System
The tournament system manages tournament registrations, status updates, team placements, and entry fees.
1. **GET `/api/tournaments`**: Lists active or completed tournaments based on filters (`status`, `mode`, `region`) with pagination support.
2. **GET `/api/tournaments/:id`**: Retrieves details of a specific tournament, populating host and participant details.
3. **POST `/api/tournaments`**: Allows authorized users (role `'host'` or `'admin'`) to create a tournament.
4. **POST `/api/tournaments/:id/join`**:
   - Deducts the entry fee from the player's wallet balance if `entryFee > 0`, logging a `'debit'` transaction.
   - Pushes a new team object containing the player's ID to `t.teams` with `paid` set to `t.entryFee > 0`.
5. **POST `/api/tournaments/:id/leave`**:
   - If `entryFee > 0` and the registration has `paid: true`, refunds `entryFee` to the player's wallet balance, logging a `'credit'` transaction.
   - Splices the user's team out of `t.teams`.
6. **POST `/api/tournaments/:id/room-code`**: Allows hosts/admins to configure the lobby ID and password (`roomId`, `roomPassword`).
7. **PATCH `/api/tournaments/:id`**: Updates general tournament details.
8. **DELETE `/api/admin/tournaments/:id` (Admin Deletion)**:
   - Restricts access to `'admin'` or `'sub_admin'`.
   - Iterates through registered teams. If a team has `paid: true`, it refunds the full entry fee to each player in that team and creates a `'credit'` transaction log.
   - Disbands/deletes the tournament document.

---

## 2. Equivalence Classes & Boundary Conditions

### A. Mock Wallet Deposit & Withdrawal
* **Transaction Amount (`amount`)**:
  - *Valid Partitions*: `amount > 0` (integer or decimal, e.g., `100`, `50.25`).
  - *Invalid Partitions*: `amount <= 0` (e.g., `0`, `-50`), missing amount field.
  - *Edge/Bug Partition*: Non-numeric strings (e.g., `'hello'`, `[]`). 
    - **Vulnerability Note**: The condition `if (!amount || amount <= 0)` fails to catch non-numeric strings because `'hello' <= 0` evaluates to `false` in JavaScript. This bypasses validation and pollutes `user.walletBalance` as `NaN`.

* **Withdrawal Balance Limit**:
  - *Valid Partitions*: `user.walletBalance > amount` (Success), `user.walletBalance == amount` (Boundary: balance becomes exactly `0`).
  - *Invalid Partitions*: `user.walletBalance < amount` (Returns 400 Insufficient funds).

### B. Tournament Join, Leave & Admin Delete
* **Wallet Balance vs. Entry Fee**:
  - *Valid Partitions*: `walletBalance > entryFee` (Deduction works), `walletBalance == entryFee` (Boundary: balance becomes exactly `0`).
  - *Invalid Partitions*: `walletBalance < entryFee` (Returns 400 Insufficient wallet balance).
* **Tournament Status**:
  - *Valid Partitions*: `'open'` (Registration/withdrawal allowed).
  - *Invalid Partitions*: `'draft'`, `'live'`, `'completed'`, `'cancelled'` (Returns 400).
* **Capacity Limit**:
  - *Valid Partitions*: `t.teams.length < t.maxTeams` (Join allowed).
  - *Invalid Partitions*: `t.teams.length == t.maxTeams` (Boundary: Returns 400 Tournament is full).
* **Registration / Double Joining**:
  - *Valid Partitions*: User is not in any team when joining; user is in a team when leaving.
  - *Invalid/Bug Partitions*: User tries to join twice.
    - **Vulnerability Note**: `joinTournament` lacks a check to see if the user is already in one of the teams. An already registered user can double-join, getting charged multiple entry fees and consuming multiple team slots.
* **Refund Eligibility**:
  - *Refund Applicable*: `team.paid === true` and `entryFee > 0`.
  - *No Refund Applicable*: `team.paid === false` or `entryFee === 0`.

---

## 3. Database Integrity & Integration Test Verification

In integration testing (`MOCK_DB=true`), the Express backend will operate on a local JSON file (`backend/mock-db.json`) instead of MongoDB. Integration tests should perform assertions directly on HTTP responses and verification of the database files.

### A. Wallet Balance and Transaction Verification Strategy
To verify deposit and withdrawal integrity, the test runner must run checks in two steps:
1. **API assertions**: Check HTTP status code and response payload structure (e.g., `success: true` and the returned `balance`).
2. **Database assertions**: Query `User` and `WalletTransaction` models (or read `mock-db.json` directly) to verify the data was persisted correctly.

#### Schema Assertions for WalletTransaction:
Every transaction created must conform to the following schema:
- `user`: Must match the authenticated user's `ObjectId`.
- `type`: Must be `'credit'` (for deposits/refunds) or `'debit'` (for withdrawals/entry fees).
- `amount`: Must exactly match the transaction value.
- `description`: String describing the source (e.g., `'Deposited funds via Gateway'`).
- `status`: Defaults to `'completed'`.

### B. Sample Node.js Assertion Logic for Tests
```javascript
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Helper to read the current state of the database file
function readDb() {
  const dbPath = path.join(__dirname, '../backend/mock-db.json');
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

// 1. Asserting Deposit API and Database Updates
async function testDeposit(token, userId) {
  const res = await fetch('http://localhost:5001/api/users/wallet/deposit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ amount: 150 })
  });
  
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.success, true);
  
  // Verify Database Persistence
  const db = readDb();
  const user = db.users.find(u => u._id.toString() === userId.toString());
  assert.strictEqual(user.walletBalance, data.balance);
  
  // Verify Transaction Log
  const tx = db.wallettransactions.find(t => t.user.toString() === userId.toString() && t.amount === 150);
  assert.ok(tx);
  assert.strictEqual(tx.type, 'credit');
  assert.strictEqual(tx.description, 'Deposited funds via Gateway');
}
```

---

## 4. Proposed Test Cases (Tiers 1–4)

### Tier 1: Feature Coverage (Happy Paths)
These tests validate that features work as intended under correct parameters.
1. **Wallet-T1-1**: Fetch wallet info for a new user -> Returns balance 0, empty transactions.
2. **Wallet-T1-2**: Deposit funds (integer amount) -> Returns updated balance, inserts credit transaction log.
3. **Wallet-T1-3**: Deposit funds (decimal amount) -> Returns correct balance, logs transaction.
4. **Wallet-T1-4**: Withdraw funds (integer amount) -> Returns updated balance, logs debit transaction.
5. **Wallet-T1-5**: List transaction history -> Returns multiple records sorted by latest first.
6. **Tournament-T1-1**: Create a free tournament -> Succeeds, returns tournament document.
7. **Tournament-T1-2**: Join a free tournament -> Registered successfully, balance remains unchanged.
8. **Tournament-T1-3**: Leave a free tournament -> Unregistered, balance unchanged.
9. **Tournament-T1-4**: Create a paid tournament -> Succeeds, returns tournament with entryFee.
10. **Tournament-T1-5**: Join a paid tournament -> Balance deducted, transaction logged, team.paid set to true.
11. **Tournament-T1-6**: Leave a paid tournament -> User removed, balance refunded, credit transaction logged.
12. **Tournament-T1-7**: Fetch single tournament -> Returns details with populated host/players.
13. **Tournament-T1-8**: Host updates room code -> Lobby info updated in tournament document.
14. **Tournament-T1-9**: Admin deletes empty tournament -> Tournament deleted, no refund actions.
15. **Tournament-T1-10**: Admin deletes paid tournament -> Tournament deleted, player balance refunded, transaction logged.

### Tier 2: Boundary & Corner Cases (Negative / Edge Cases)
These tests target extreme inputs, capacity boundaries, unauthorized states, and error handling.
1. **Wallet-T2-1**: Deposit with negative value -> Returns 400 Bad Request.
2. **Wallet-T2-2**: Deposit with zero value -> Returns 400 Bad Request.
3. **Wallet-T2-3**: Deposit with missing payload amount -> Returns 400 Bad Request.
4. **Wallet-T2-4**: Deposit with non-numeric string (e.g. `'hello'`) -> Verifies if validation catches it (currently returns NaN due to parsing bug).
5. **Wallet-T2-5**: Withdraw with negative value -> Returns 400 Bad Request.
6. **Wallet-T2-6**: Withdraw with zero value -> Returns 400 Bad Request.
7. **Wallet-T2-7**: Withdraw exceeding current balance -> Returns 400 Insufficient funds.
8. **Tournament-T2-1**: Join paid tournament with insufficient balance -> Returns 400 Insufficient balance.
9. **Tournament-T2-2**: Join tournament with balance exactly equal to entry fee (boundary) -> Joins, balance becomes 0.
10. **Tournament-T2-3**: Join full tournament (maxTeams reached) -> Returns 400 Tournament is full.
11. **Tournament-T2-4**: Join tournament in 'draft' status -> Returns 400.
12. **Tournament-T2-5**: Join tournament in 'live' status -> Returns 400.
13. **Tournament-T2-6**: Leave tournament that is 'live' -> Returns 400.
14. **Tournament-T2-7**: Leave tournament the player didn't join -> Returns 400.
15. **Tournament-T2-8**: Duplicate join request by same player -> Edge case to verify prevention (or handles gracefully if allowed).
16. **Tournament-T2-9**: Update room code as non-host/non-admin -> Returns 403 Forbidden.
17. **Tournament-T2-10**: Admin delete tournament containing unpaid participants (free entries) -> Verifies no refund transactions are triggered.

### Tier 3: Cross-Feature Combinations
Tests interactions between wallet updates and tournament flows.
1. **Combo-T3-1**: Deposit funds -> Join paid tournament -> Leave paid tournament -> Verify wallet balance is identical to the initial deposit amount.
2. **Combo-T3-2**: Deposit funds -> Join multiple paid tournaments -> Verify wallet balance is decremented by sum of fees, and logs record multiple debits.
3. **Combo-T3-3**: Deposit funds -> Join paid tournament -> Admin deletes tournament -> Verify balance is refunded and transaction logs record credit.
4. **Combo-T3-4**: Partially fund wallet -> Attempt to join paid tournament (fails) -> Deposit remaining balance -> Join paid tournament (succeeds).
5. **Combo-T3-5**: Join tournament -> Withdraw remaining wallet funds -> Verify registration is unaffected.

### Tier 4: Real-World Scenarios (End-to-End Workflows)
Tests workflow lifecycles under realistic user environments.
1. **Scenario-T4-1: Multi-User Tournament Registration**
   - Admin creates a tournament (entryFee = 100, maxTeams = 2).
   - User A deposits 100, joins tournament.
   - User B deposits 150, joins tournament.
   - User C deposits 100, attempts to join -> Fails (Tournament is full).
   - User A leaves tournament -> Refunded, slot opens up.
   - User C attempts to join again -> Succeeds, balance deducted.
2. **Scenario-T4-2: Bulk Refund on Admin Disbandment**
   - Host creates a tournament (entryFee = 50).
   - User A, B, and C register, deposit, and join.
   - Admin deletes the tournament.
   - Verify:
     - User A, B, C balances are increased by 50.
     - 3 credit transactions are recorded in the database.
     - Tournament document is successfully removed from mock DB.
