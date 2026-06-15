# Test Infrastructure Mapping (104 Integration Test Cases)

This document maps out the comprehensive integration test suite for the ARENA X backend, consisting of **9 features** across **4 Tiers** of complexity (Tiers 1-4) with a total of **104 distinct test cases**.

---

## Tiers Overview
* **Tier 1: Unit & Sanity** - Basic validation, single endpoint tests with valid inputs.
* **Tier 2: Functional Validation** - Inputs validation, boundary values, error responses, state changes.
* **Tier 3: Multi-step Integration** - Sequential operations involving multiple endpoints, state propagation across tables.
* **Tier 4: Edge Cases & Hardening** - Security authorization checks, invalid formats, NaN injections, race/duplicate prevention.

---

## 9 Features & 104 Test Cases

### Feature 1: Wallet Deposits (12 cases)
- **Tier 1 (Sanity):**
  - `TC001`: Deposit $10 successfully for User A.
  - `TC002`: Deposit $50 successfully for User B.
  - `TC003`: Deposit $100 successfully for User C.
- **Tier 2 (Functional/Boundary):**
  - `TC004`: Deposit boundary value $0.01 successfully.
  - `TC005`: Deposit large boundary value $1,000,000 successfully.
  - `TC006`: Deposit $0 fails (rejected with 400).
  - `TC007`: Deposit negative amount (e.g. -$5) fails.
- **Tier 3 (Integration):**
  - `TC008`: Deposit multiple times sequentially and verify cumulative balance.
  - `TC009`: Deposit by different users independently without cross-impact.
- **Tier 4 (Hardening):**
  - `TC010`: Deposit with invalid structure (object `{ amount: 10 }` inside nested property) fails.
  - `TC011`: Deposit with NaN string `"NaN"` is rejected with 400.
  - `TC012`: Deposit with undefined/null amount is rejected with 400.

### Feature 2: Wallet Withdrawals (12 cases)
- **Tier 1 (Sanity):**
  - `TC013`: Withdraw $5 successfully for User A.
  - `TC014`: Withdraw $20 successfully for User B.
- **Tier 2 (Functional/Boundary):**
  - `TC015`: Withdraw boundary value $0.01 successfully.
  - `TC016`: Withdraw exact total balance successfully, resulting in $0.
  - `TC017`: Withdraw $0 fails (rejected with 400).
  - `TC018`: Withdraw negative amount (e.g. -$10) fails.
- **Tier 3 (Integration):**
  - `TC019`: Withdraw multiple times sequentially and verify cumulative balance.
  - `TC020`: Withdraw from User A and verify User B's balance remains unchanged.
  - `TC021`: Attempt to withdraw more than user's balance fails (insufficient funds).
- **Tier 4 (Hardening):**
  - `TC022`: Withdraw with invalid structure (object `{ amount: 5 }`) fails.
  - `TC023`: Withdraw with NaN string `"NaN"` is rejected with 400.
  - `TC024`: Withdraw with undefined/null amount is rejected with 400.

### Feature 3: Wallet Transaction Logging (11 cases)
- **Tier 1 (Sanity):**
  - `TC025`: Verify a transaction log exists after successful deposit.
  - `TC026`: Verify transaction log details (type: 'credit', amount, description).
  - `TC027`: Verify a transaction log exists after successful withdrawal.
  - `TC028`: Verify transaction log details (type: 'debit', amount, description).
- **Tier 2 (Functional/Queries):**
  - `TC029`: Retrieve transaction list contains all deposit and withdraw logs.
  - `TC030`: Transaction list returns correct count (limit and sorting).
- **Tier 3 (Integration):**
  - `TC031`: Verify transaction references are correctly stored for tournaments.
  - `TC032`: Transaction log history is preserved across subsequent transactions.
- **Tier 4 (Hardening):**
  - `TC033`: Transaction records cannot be manipulated or modified by normal users via API.
  - `TC034`: Unsuccessful transactions (failed deposit/withdraw) do not generate logs.
  - `TC035`: Failed withdrawal due to insufficient funds does not create transaction log.

### Feature 4: Tournament Registration (12 cases)
- **Tier 1 (Sanity):**
  - `TC036`: Join open tournament with $0 entry fee successfully.
  - `TC037`: Join open tournament with positive entry fee successfully.
- **Tier 2 (Functional/Deductions):**
  - `TC038`: Verify wallet balance is deducted exactly by entry fee amount on join.
  - `TC039`: Verify join fails when user has insufficient balance.
- **Tier 3 (Integration):**
  - `TC040`: Multiple users join the same tournament, all deducted entry fees.
  - `TC041`: Join a tournament that does not exist fails (404).
  - `TC042`: Join a tournament that is not open (e.g. status 'live') fails (400).
  - `TC043`: Join a tournament that is not open (e.g. status 'completed') fails (400).
  - `TC044`: Join tournament updates `teams` array correctly with player IDs.
- **Tier 4 (Hardening):**
  - `TC045`: Join tournament that is full (reaches maxTeams limit) fails.
  - `TC046`: Join tournament and check that transaction reference matches tournament ID.
  - `TC047`: Check entry fee deduction is logged as 'debit' type WalletTransaction.

### Feature 5: Tournament Leave & Refunds (11 cases)
- **Tier 1 (Sanity):**
  - `TC048`: Leave tournament successfully when registered.
- **Tier 2 (Functional/Refunds):**
  - `TC049`: Leave tournament with $0 entry fee refunds nothing.
  - `TC050`: Leave tournament with positive entry fee refunds the exact fee to wallet.
  - `TC051`: Verify refund creates credit WalletTransaction.
- **Tier 3 (Integration):**
  - `TC052`: Leave tournament that is 'live' fails (not allowed after matches start).
  - `TC053`: Leave tournament that does not exist fails (404).
  - `TC054`: User trying to leave a tournament they are not registered in fails.
- **Tier 4 (Hardening):**
  - `TC055`: Leave tournament updates `teams` list (removes user).
  - `TC056`: Multi-step: join, leave, check balance, join again, check balance.
  - `TC057`: Refund transaction logs have correct description and reference ID.
  - `TC058`: Repeated leave request by the same user fails.

### Feature 6: Admin Tournament Deletion (11 cases)
- **Tier 1 (Sanity):**
  - `TC059`: Admin deletes a tournament successfully.
- **Tier 2 (Functional/Refunds):**
  - `TC060`: Deleting tournament with no registered players succeeds.
  - `TC061`: Deleting tournament with registered players refunds all player entry fees.
  - `TC062`: Refund transaction logs created for all refunded players.
- **Tier 3 (Integration/Auth):**
  - `TC063`: Non-admin (player) cannot delete a tournament (fails with 403 or 401).
  - `TC064`: Non-admin host cannot delete via admin endpoint.
- **Tier 4 (Hardening):**
  - `TC065`: Deletion of non-existent tournament returns 404.
  - `TC066`: Deleting tournament with free entry does not trigger wallet transactions but deletes it.
  - `TC067`: Verify players' balances are updated synchronously.
  - `TC068`: Verify subsequent queries on deleted tournament return 404.
  - `TC069`: Verify transaction logs for all refunded users are present and correct.

### Feature 7: Clan Management - Leaving (11 cases)
- **Tier 1 (Sanity):**
  - `TC070`: Normal member leaves a clan successfully.
- **Tier 2 (Functional/Rules):**
  - `TC071`: Clan leader of a multi-member clan is blocked from leaving.
  - `TC072`: Clan leader of a single-member clan leaving disbands the clan.
- **Tier 3 (Integration):**
  - `TC073`: Leaving user's `clan` reference is set to null.
  - `TC074`: Leaving user's `role` is set to `'player'` if they were leader of single-member clan.
  - `TC075`: User not in a clan trying to leave a clan fails.
  - `TC076`: Normal member leaving updates the clan's `members` list.
- **Tier 4 (Hardening):**
  - `TC077`: Leaving a non-existent clan fails.
  - `TC078`: Kicked member leaving (redundancy test) fails.
  - `TC079`: Disbanded clan details no longer accessible via list/get APIs.
  - `TC080`: Rejoining after leaving succeeds if requirements met.

### Feature 8: Clan Leadership Transfer (11 cases)
- **Tier 1 (Sanity):**
  - `TC081`: Clan leader transfers leadership to a member successfully.
- **Tier 2 (Functional/Roles):**
  - `TC082`: Verify new leader role changes to `'clan_leader'`.
  - `TC083`: Verify old leader role changes to `'player'`.
  - `TC084`: Verify clan `leader` field is updated to the new leader's ID.
- **Tier 3 (Integration):**
  - `TC085`: Transfer leadership to a user who is not a member fails.
  - `TC086`: Non-leader trying to transfer leadership fails with 403.
  - `TC087`: Transfer leadership to oneself fails.
- **Tier 4 (Hardening):**
  - `TC088`: Transfer leadership to a non-existent user fails.
  - `TC089`: Transfer leadership with invalid ID format fails.
  - `TC090`: Transfer leadership to a banned user fails.
  - `TC091`: Transfer leadership in a clan that does not exist fails.

### Feature 9: Chat & Messaging (13 cases)
- **Tier 1 (Sanity):**
  - `TC092`: Send direct message successfully.
  - `TC093`: Retrieve direct message history successfully.
- **Tier 2 (Functional/Request):**
  - `TC094`: First contact message creates a chat channel request (`isRequest: true`, `isAccepted: false`).
  - `TC095`: Verify message remains unread initially.
- **Tier 3 (Integration/Acceptance):**
  - `TC096`: Recipient accepts chat request.
  - `TC097`: Verify accept status changes to `isAccepted: true` and `isRequest: false`.
  - `TC098`: Recipient hides/ignores chat request.
  - `TC099`: Verify ignore status changes to `isIgnored: true` and `isRequest: false`.
- **Tier 4 (Hardening/Read Status):**
  - `TC100`: Messages are NOT marked as read before the request is accepted.
  - `TC101`: Messages are automatically marked as read upon accepting the request.
  - `TC102`: Blocked user cannot send messages (request rejected with 400).
  - `TC103`: Messages between blocked users are not delivered or read.
  - `TC104`: Messages persist across sessions and mock database saves.

---

## Execution and Verification
All 104 tests are implemented in `backend/tests/integration.js` using a clean, programmatic test runner that runs against the mock JSON database. Run them using:
```bash
npm run test:integration
```
