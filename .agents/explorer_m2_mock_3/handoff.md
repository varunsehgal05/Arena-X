# Handoff Report: Mock Wallet Deposit & Withdrawal Verification Requirements Analysis

## 1. Observation

During the codebase investigation under `/home/noob/Downloads/ARENA-X/`, the following details were observed:

### A. Wallet API Endpoints
In `backend/routes/users.js`, four endpoints handle wallet operations:
1. **GET `/api/users/wallet`** (Lines 94–106): Retrieves the authenticated user's wallet balance and transactions.
2. **POST `/api/users/wallet/deposit`** (Lines 108–131): Performs mock deposit of funds.
3. **POST `/api/users/wallet/withdraw`** (Lines 133–159): Performs mock withdrawal of funds.
4. **GET `/api/users/wallet/transactions`** (Lines 161–170): Retrieves the transaction history for the user.

Verbatim implementation of the deposit and withdrawal endpoints from `backend/routes/users.js`:
```javascript
// POST /api/users/wallet/deposit — Mock deposit money
router.post('/wallet/deposit', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    // Update user balance
    const user = await User.findById(req.user.id);
    user.walletBalance += Number(amount);
    await user.save();

    // Create transaction record
    await WalletTransaction.create({
      user: req.user.id,
      type: 'credit',
      amount: Number(amount),
      description: 'Deposited funds via Gateway',
    });

    res.json({ success: true, balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/wallet/withdraw — Mock withdraw money
router.post('/wallet/withdraw', protect, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    const user = await User.findById(req.user.id);
    if (user.walletBalance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient funds' });
    }

    user.walletBalance -= Number(amount);
    await user.save();

    // Create transaction record
    await WalletTransaction.create({
      user: req.user.id,
      type: 'debit',
      amount: Number(amount),
      description: req.body.description || 'Withdrawn funds',
    });

    res.json({ success: true, balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
```

### B. Authorization
Both routes use the `protect` middleware (`backend/middleware/auth.js`, lines 4–19):
```javascript
exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    if (req.user.banned) return res.status(403).json({ success: false, message: 'Account banned' });
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};
```
This correctly enforces authentication via a JWT Bearer token and attaches the user document to `req.user`.

### C. Local Mock Setup
1. **Integration**: In `backend/server.js` (lines 4–16), when `MOCK_DB === 'true'` is defined in `.env`, the server patches Node's module system so that all `require('mongoose')` statements are intercepted and redirected to load `backend/mongoose-mock.js`.
2. **Persistence**: `mongoose-mock.js` defines an in-memory representation of MongoDB database collections and persists changes synchronously to `backend/mock-db.json` using `fs.writeFileSync`.
3. **Seeding**: `backend/seed.js` sets initial mock records including user wallet balances (e.g. VarunX starts with `2450`, ZeroX with `5800`).

---

## 2. Logic Chain

From the observed code, we trace the following logic chains to identify core bugs and security gaps:

### A. Input Validation Vulnerability (NaN Infection)
1. **Observation**: Deposit and withdrawal routes validate inputs using:
   `if (!amount || amount <= 0) return res.status(400)...`
2. **Logic Step 1**: If the user sends a non-numeric string, such as `amount: "abc"` or `amount: "NaN"`, or an array `amount: ["abc"]`:
   - `!amount` evaluates to `false` because it's a truthy string/array.
   - `amount <= 0` (e.g. `"abc" <= 0`) evaluates to `false` (since comparison against NaN is always false in JS).
3. **Logic Step 2**: The validation condition is bypassed, and the execution proceeds.
4. **Logic Step 3**: The balance updates evaluate `Number(amount)`. For `amount: "abc"`, `Number("abc")` returns `NaN`.
5. **Logic Step 4**: The operation `user.walletBalance += NaN` makes `user.walletBalance` equal to `NaN`.
6. **Logic Step 5**: Once a user's `walletBalance` is infected with `NaN`, all subsequent transactions (deposits, withdrawals, tournament entry fee checks) fail because `NaN` comparisons and math operations always return `false` or `NaN`.
7. **Logic Step 6**: Similarly, if `amount: true` is sent, `!true` is `false`, and `true <= 0` is `false`. The validation passes, and `Number(true)` yields `1`, increasing the balance by 1.

### B. Race Condition Vulnerability (Double Spending / Balance Overwrite)
1. **Observation**: Deposit and withdrawal endpoints update balance using a read-modify-write pattern:
   ```javascript
   const user = await User.findById(req.user.id);
   user.walletBalance += Number(amount); // (or -= Number(amount))
   await user.save();
   ```
2. **Logic Step 1**: If two concurrent withdrawal requests (Request A and Request B) of `$80` are sent by a user with a balance of `$100`:
   - Request A queries `findById` and reads `walletBalance = 100`. It passes the check `user.walletBalance < amount` (`100 < 80` is false).
   - Request B queries `findById` concurrently and reads `walletBalance = 100`. It also passes the check.
   - Request A subtracts `80` in memory (`20`) and saves the document to the database.
   - Request B subtracts `80` in memory (`20`) and saves the document to the database, overwriting Request A's save.
3. **Logic Step 2**: The user successfully receives `$160` value while their database balance remains at `$20`, allowing double spending and overdrawing the wallet.
4. **Logic Step 3**: In deposit scenarios, concurrent deposits can overwrite each other, causing one of the deposits to be lost.

---

## 3. Caveats

- **Mock DB limitations**: The race condition is highly visible under high concurrency on a real multi-threaded MongoDB setup. In the single-threaded Node.js environment backed by the synchronous file writing in `mongoose-mock.js`, race conditions can still occur if there are intermediate asynchronous awaits (such as `await User.findById(...)` yielding control to the event loop before updates).
- **Environment assumption**: The analysis assumes the body parser in Express is configured (`express.json()` is present in `server.js` line 32), which allows sending structured JSON bodies containing various types (arrays, strings, booleans, objects).

---

## 4. Conclusion

The current mock wallet implementation contains critical vulnerabilities and architecture flaws:
1. **Input validation bypass**: Leads to `NaN` balance corruption and balance manipulation via boolean payloads.
2. **Non-atomic wallet updates**: Exposes the application to double-spending and balance-overwrite race conditions.

### Recommended Fixes

1. **Strict Numeric Validation**:
   Validate that the input `amount` is a valid, positive, finite number:
   ```javascript
   const numericAmount = Number(amount);
   if (isNaN(numericAmount) || numericAmount <= 0 || !isFinite(numericAmount)) {
     return res.status(400).json({ success: false, message: 'Invalid amount' });
   }
   ```

2. **Atomic Database Operations**:
   Use MongoDB's atomic `$inc` updates and query-level balance checks instead of document-level modification and saving.
   - **For Deposit**:
     ```javascript
     const user = await User.findByIdAndUpdate(
       req.user.id,
       { $inc: { walletBalance: numericAmount } },
       { new: true }
     );
     ```
   - **For Withdrawal**:
     ```javascript
     const user = await User.findOneAndUpdate(
       { _id: req.user.id, walletBalance: { $gte: numericAmount } },
       { $inc: { walletBalance: -numericAmount } },
       { new: true }
     );
     if (!user) {
       return res.status(400).json({ success: false, message: 'Insufficient funds' });
     }
     ```

---

## 5. Verification Method

### A. Manual Verification Setup
1. Set `MOCK_DB=true` in `backend/.env`.
2. Start the backend:
   ```bash
   cd backend
   npm run dev
   ```

### B. Verification Requests
Use a HTTP client (like Postman or curl) to test the vulnerabilities:

1. **Verify NaN Infection (Deposit)**:
   Submit a POST request to `/api/users/wallet/deposit` with headers:
   `Authorization: Bearer <JWT_TOKEN>`
   `Content-Type: application/json`
   Payload:
   ```json
   { "amount": "abc" }
   ```
   **Pass Condition**: API returns `400 Bad Request` with message `Invalid amount`.
   **Fail Condition (Current)**: API returns `200 OK` with balance `null` or `NaN`, and `backend/mock-db.json` shows the user's `walletBalance` as `null` or `NaN`.

2. **Verify Boolean Abuse (Deposit)**:
   Submit a POST request to `/api/users/wallet/deposit` with:
   Payload:
   ```json
   { "amount": true }
   ```
   **Pass Condition**: API returns `400 Bad Request`.
   **Fail Condition (Current)**: API returns `200 OK` and increments the user's balance by 1.

3. **Verify Double Spending (Withdrawal)**:
   Submit a POST request to `/api/users/wallet/withdraw` with:
   Payload:
   ```json
   { "amount": "abc" }
   ```
   **Pass Condition**: API returns `400 Bad Request`.
   **Fail Condition (Current)**: API returns `200 OK` and infects balance with `NaN`.
