# Handoff Report — Mock Wallet Verification

This report details the findings from the investigation of the Mock Wallet Deposit & Withdrawal system and mock database persistence integration.

## 1. Observation

### Target API Endpoints and Code Locations
- **GET `/api/users/wallet`**:
  - Location: `backend/routes/users.js` (Lines 94-106)
  - Purpose: Returns the user's `walletBalance` and the last 50 transactions.
- **POST `/api/users/wallet/deposit`**:
  - Location: `backend/routes/users.js` (Lines 108-131)
  - Purpose: Simulates a fund deposit (credit).
- **POST `/api/users/wallet/withdraw`**:
  - Location: `backend/routes/users.js` (Lines 133-159)
  - Purpose: Simulates a fund withdrawal (debit).
- **GET `/api/users/wallet/transactions`**:
  - Location: `backend/routes/users.js` (Lines 161-169)
  - Purpose: Returns transaction history and balance.

### Implementation Details: Validation and Logic
In both `deposit` and `withdraw` routes, input validation is defined as follows:
- Line 112 (Deposit) & Line 137 (Withdraw):
  ```javascript
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
  ```
- Line 116 (Deposit): Updates user balance.
  ```javascript
  user.walletBalance += Number(amount);
  ```
- Line 140-141 (Withdraw): Checks for insufficient funds.
  ```javascript
  if (user.walletBalance < amount) {
    return res.status(400).json({ success: false, message: 'Insufficient funds' });
  }
  ```
- Line 144 (Withdraw): Deducts user balance.
  ```javascript
  user.walletBalance -= Number(amount);
  ```

### Implementation Details: Authorization/Authentication
- All mock wallet routes use the `protect` middleware imported from `backend/middleware/auth.js` (Lines 4-19).
- The middleware checks for JWT in the `Authorization` header (`Bearer <token>`), verifies it, and queries the user via `User.findById(decoded.id).select('-password')`.
- It blocks banned users (`req.user.banned` is true) with a `403 Forbidden` response.

### Implementation Details: Database Persistence & Mock Integration
- If `process.env.MOCK_DB === 'true'` (set in `.env`), `backend/server.js` monkeypatches module resolution:
  ```javascript
  const Module = require('module');
  const originalRequire = Module.prototype.require;
  Module.prototype.require = function(id) {
    if (id === 'mongoose') {
      const parentFile = this.filename || '';
      if (!parentFile.includes('mongoose-mock.js')) {
        return originalRequire.call(this, path.join(__dirname, 'mongoose-mock'));
      }
    }
    return originalRequire.apply(this, arguments);
  };
  ```
- Under mock mode, imports of `mongoose` resolve to `backend/mongoose-mock.js`, which maps model actions to JSON database collections inside `backend/mock-db.json`.
- The `WalletTransaction` collection has the schema specified in `backend/models/index.js` (Lines 3-10):
  - `user`: ObjectId, ref `'User'` (required)
  - `type`: String, enum `['credit', 'debit']` (required)
  - `amount`: Number (required)
  - `description`: String (required)
  - `status`: String, default `'completed'`
- `WalletTransaction.create(...)` translates to document instantiation and synchronous save via `fs.writeFileSync(dbPath, ...)` in `mongoose-mock.js` (Lines 443-477).

---

## 2. Logic Chain

From the observations, several design concerns and bugs are evident:

1. **Input Validation Loophole (`NaN` Pollution Bug)**:
   - **Premise 1**: The validation check is `if (!amount || amount <= 0)`.
   - **Premise 2**: In JavaScript, if `amount` is a non-numeric string (e.g. `"hello"`), `!amount` is `false`, and `"hello" <= 0` is `false` (since any comparison between `NaN` and `0` is false).
   - **Premise 3**: Therefore, passing `{ "amount": "hello" }` bypasses the validation constraint.
   - **Premise 4**: Line 116 performs `user.walletBalance += Number("hello")`, which results in `NaN`. The user's balance and subsequent transaction log (`amount: NaN`) are saved to `mock-db.json`.
   - **Conclusion**: The mock API is vulnerable to database corruption via non-numeric input values. To resolve this, validation must explicitly check:
     ```javascript
     if (typeof amount !== 'number' || isNaN(amount) || amount <= 0)
     ```

2. **No Upper Boundary Check**:
   - **Premise**: There is no maximum limit constraint checked for `amount`.
   - **Conclusion**: A user can deposit/withdraw arbitrary values (e.g., `1e20`), which could cause integer overflow or scientific notation string serialization errors in JSON database dumps.

3. **Mock DB Persistence**:
   - **Premise**: `mongoose-mock.js` handles file operations synchronously.
   - **Conclusion**: Because transactions and user models are successfully saved to `mock-db.json` under `MOCK_DB === 'true'`, verification can be automated by executing test scenarios and asserting file structure values directly inside `mock-db.json`.

---

## 3. Caveats

- Our scope is strictly read-only and focused on backend verification. No changes have been implemented to fix these bugs.
- Razorpay payment gateway verification was officially cancelled by the orchestrator scope adjustment, so it was excluded from active analysis.
- Tests will require a clean `mock-db.json` reset during execution to avoid cumulative state conflicts between separate runs.

---

## 4. Conclusion

- The Mock Wallet API endpoints are protected by standard JWT authentication and correctly log transaction histories in the `WalletTransaction` collection.
- However, the validation checks in `POST /api/users/wallet/deposit` and `POST /api/users/wallet/withdraw` contain a critical validation bypass bug that allows non-numeric strings to pollute the user balance with `NaN` in `mock-db.json`.
- Integrating a test runner that exercises these endpoints (happy paths, negative amounts, invalid string types, and balance limit boundaries) and asserts both the HTTP responses and `mock-db.json` contents is recommended for full verification.

---

## 5. Verification Method

To independently verify these findings:
1. Start the API locally in mock mode:
   ```bash
   PORT=5000 MOCK_DB=true JWT_SECRET=testsecret node backend/server.js
   ```
2. Send a POST request to `/api/users/wallet/deposit` with:
   - Header: `Authorization: Bearer <valid_jwt>`
   - Body: `{ "amount": "invalid_string" }`
3. Inspect `backend/mock-db.json` and note that the user's `walletBalance` and the corresponding `wallettransaction.amount` have been corrupted to `NaN`.
