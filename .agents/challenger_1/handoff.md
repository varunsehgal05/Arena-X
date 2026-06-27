# Handoff Report

## 1. Observation

### Wallet Validation Defect
In `backend/routes/users.js`, the deposit and withdrawal amounts are parsed and checked as follows:
```javascript
172:     const { amount } = req.body;
173:     const parsedAmount = Number(amount);
174:     if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
```
and:
```javascript
198:     const { amount } = req.body;
199:     const parsedAmount = Number(amount);
200:     if (isNaN(parsedAmount) || parsedAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
```

In the mock database handling (`backend/mongoose-mock.js`), the database state is persisted using:
```javascript
59: function saveDb(db) {
60:   try {
61:     fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
...
```

When we executed the stress test script `backend/tests/stress.js`, we observed the following output regarding `Infinity` inputs:
```
      [Success Allowed] amount: "Infinity" -> balance changed from 500 to 0
❌ STRESS TEST: Wallet Deposit with string "Infinity": Balance should not decrease
AssertionError [ERR_ASSERTION]: Balance should not decrease
```

### Tournament Deletion Refund Behavior
In `backend/routes/admin.js`, the logic for refunding players upon tournament deletion is:
```javascript
181:     // Refund entry fee if paid
182:     if (tournament.entryFee > 0 && tournament.teams && tournament.teams.length > 0) {
183:       for (const team of tournament.teams) {
184:         if (team.paid && team.players && team.players.length > 0) {
185:           const playerId = team.players[0];
186:           const player = await User.findById(playerId);
187:           if (player) {
188:             player.walletBalance += Number(tournament.entryFee);
189:             await player.save();
190:             await WalletTransaction.create({
191:               user: player._id,
192:               type: 'credit',
193:               amount: Number(tournament.entryFee),
194:               description: `Refund: Tournament Deleted — ${tournament.title}`,
195:               reference: tournament._id.toString(),
196:             });
197:           }
198:         }
199:       }
200:     }
```

During execution of `backend/tests/stress.js`, the multi-player tournament deletion test passed:
```
✅ STRESS TEST: Tournament deletion with multi-player team refunds leader once
```

---

## 2. Logic Chain

### Wallet Input Vulnerability
1. In JavaScript, `Number("Infinity")` returns `Infinity`.
2. Calling `isNaN(Infinity)` returns `false`, and `Infinity <= 0` returns `false`.
3. Therefore, the check `isNaN(parsedAmount) || parsedAmount <= 0` does not catch `Infinity` or `"Infinity"`, permitting it to bypass the validation block.
4. The user's `walletBalance` in memory is updated to `Infinity` (e.g. `500 + Infinity = Infinity`).
5. When the database is saved using `JSON.stringify()`, `Infinity` is serialized as `null` in the JSON file.
6. Upon database reload (via `loadDb`), the `null` value is parsed and replaced with the schema's default value `0` (or remains `null` in document object), resulting in the balance dropping from `500` to `0` and corrupting state.

### Tournament Deletion Refund Validation
1. The deletion loop iterates through the list of registered teams (`tournament.teams`).
2. For each team, if the team has paid, the code identifies the first player in the players list (`team.players[0]`) as the refund recipient (`playerId`).
3. Only this leader (`team.players[0]`) is retrieved and has their `walletBalance` updated. Other players in the array (`team.players[1]`, etc.) are ignored for refund purposes.
4. Exactly one transaction log and one wallet balance update occur for each team leader, ensuring there is no duplication or leakage of refunds.

---

## 3. Caveats

- In-memory state of the mock DB: The corruption of the wallet balance to `0` only manifests after the database JSON file is reloaded (which happens frequently as `mongoose-mock.js` calls `loadDb()` on every query operation). If the server holds documents in an active cache without reload, the value would stay `Infinity`, leading to other numerical errors (like `Infinity - Infinity = NaN` upon withdrawal).
- Other JavaScript-specific number conversions:
  - `Number(true)` equals `1` and `Number([10])` equals `10`. Both are accepted by the endpoint and increment the balance correctly (no `NaN` or corruption occurs).
  - While this is technically lax type validation, it does not corrupt the database state to `NaN`.

---

## 4. Conclusion

- **Bug Found**: The wallet deposit and withdraw endpoints are vulnerable to `Infinity` inputs, which bypass standard validation checks and corrupt the wallet balance (resetting it to `0` after serialization to `null` in JSON).
- **Remediation**: The validator should use `!Number.isFinite(parsedAmount)` instead of (or in addition to) `isNaN(parsedAmount)` to prevent infinite amount submissions.
- **Fairness/Refunds**: The tournament deletion logic is secure against refund leaks/duplicates in multi-player teams, correctly refunding the leader exactly once.

---

## 5. Verification Method

To independently run and verify the adversarial stress test suite, run:
```bash
PORT=5001 MOCK_DB=true JWT_SECRET=testsecret JWT_EXPIRE=7d NODE_ENV=test MONGO_URI=mongodb://mock CLIENT_URL=http://localhost:3000 node backend/tests/stress.js
```
Expected output will show 24/25 checks passing, with the `Wallet Deposit with string "Infinity"` check failing due to the corruption assertion.

To run the standard integration test suite:
```bash
PORT=5001 MOCK_DB=true JWT_SECRET=testsecret NODE_ENV=test MONGO_URI=mongodb://mock CLIENT_URL=http://localhost:3000 npm --prefix backend run test:integration
```
Expected output shows 104/104 tests passing.
