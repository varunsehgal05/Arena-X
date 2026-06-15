# Handoff Report

## 1. Observation
- **Codebase Locations Investigated**:
  - `backend/routes/users.js`
  - `backend/routes/tournaments.js`
  - `backend/routes/admin.js`
  - `backend/controllers/tournamentController.js`
  - `backend/mongoose-mock.js`
- **Deposit & Withdrawal Handlers** (in `backend/routes/users.js`):
  - Line 109-131: `POST /api/users/wallet/deposit` handles manual credits.
    - Conditionally validates inputs: `if (!amount || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });` (Line 112).
    - Logs a `credit` transaction in `WalletTransaction` (Line 120-125).
  - Line 134-159: `POST /api/users/wallet/withdraw` handles manual debits.
    - Uses the same amount check (Line 137).
    - Logs a `debit` transaction in `WalletTransaction` (Line 148-153).
- **Tournament Actions & Refund Handlers**:
  - `POST /api/tournaments/:id/join` (in `backend/controllers/tournamentController.js` at line 50-77):
    - Line 62-69: Deducts the entry fee from the joining user:
      ```javascript
      user.walletBalance -= t.entryFee;
      await user.save();
      await WalletTransaction.create({
        user: user._id, type: 'debit', amount: t.entryFee,
        description: `Tournament Entry — ${t.title}`, reference: t._id.toString(),
      });
      ```
    - Line 71: Registers the user: `t.teams.push({ players: [req.user.id], paid: t.entryFee > 0 });`
  - `POST /api/tournaments/:id/leave` (in `backend/controllers/tournamentController.js` at line 110-147):
    - Line 125-136: If the user paid and `t.entryFee > 0`, it credits them back and logs a transaction:
      ```javascript
      user.walletBalance += Number(t.entryFee);
      await user.save();
      await WalletTransaction.create({
        user: user._id,
        type: 'credit',
        amount: Number(t.entryFee),
        description: `Refund: Tournament Entry — ${t.title}`,
        reference: t._id.toString(),
      });
      ```
  - `DELETE /api/admin/tournaments/:id` (in `backend/routes/admin.js` at line 170-208):
    - Line 181-201: Iterates through teams and players, crediting each player and creating a refund transaction:
      ```javascript
      player.walletBalance += Number(tournament.entryFee);
      await player.save();
      await WalletTransaction.create({
        user: player._id,
        type: 'credit',
        amount: Number(tournament.entryFee),
        description: `Refund: Tournament Deleted — ${tournament.title}`,
        reference: tournament._id.toString(),
      });
      ```

## 2. Logic Chain
- **Vulnerability/Validation Loophole in Amount Checking**:
  - Observation: Both deposit and withdraw use `if (!amount || amount <= 0)` for validation.
  - Reason: In JavaScript, `!amount` is false for non-empty strings, and any comparison of `NaN` (such as `Number('hello') <= 0`) is false.
  - Deduction: Therefore, a request body like `{ "amount": "hello" }` will pass this condition. When calculating `user.walletBalance += Number(amount)`, the user's balance will become `NaN` in mock-db.json, corrupting the database.
- **Double Joining Vulnerability**:
  - Observation: `joinTournament` checks if tournament is full (`t.teams.length >= t.maxTeams`) and checks player balance, but it does NOT check if the player already belongs to one of the teams in `t.teams`.
  - Deduction: Therefore, a player can join a tournament multiple times, consuming slots and getting debited multiple times.
- **Verification Strategy**:
  - By setting `MOCK_DB=true`, all CRUD operations run against `backend/mock-db.json`. Asserting database state directly in the JSON file after API invocations ensures maximum validation confidence for state consistency.

## 3. Caveats
- Investigated only the backend wallet/tournament logic. Did not examine frontend integration details.
- Assumed standard Node `fetch` API will be used in the test runner as indicated in `SCOPE.md`.
- Razorpay payment endpoints have been excluded from active test designs as requested by the parent agent instruction.

## 4. Conclusion
- The mock wallet and tournament flows can be rigorously tested by writing an integration test runner that spawns the backend Express app in mock mode (`MOCK_DB=true`), runs specific REST calls, and inspects `backend/mock-db.json` to verify balance values and transaction log insertions.
- Important validation edge-cases (the `NaN` input injection and the duplicate join request) must be covered to verify security.

## 5. Verification Method
- **Inspection**: View files `/backend/routes/users.js` (Lines 109-159), `/backend/controllers/tournamentController.js` (Lines 50-77, 110-147), and `/backend/routes/admin.js` (Lines 170-208) to verify line-by-line observations.
- **Database Logs**: Open `backend/mock-db.json` after running the dev backend and calling mock endpoints, verifying schema attributes of the written `wallettransactions` array.
