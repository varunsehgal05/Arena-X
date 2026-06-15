# Test Infrastructure & Test Case Design Plan

This plan describes the layout of the test cases and the structure of `TEST_INFRA.md` and `TEST_READY.md`.

## Features and Tiers

There are 9 key features to cover:
1. **Wallet Deposits (Mock Deposit)**: `POST /api/users/wallet/deposit`
2. **Wallet Withdrawals (Mock Withdraw)**: `POST /api/users/wallet/withdraw`
3. **Tournament Joins**: `POST /api/tournaments/:id/join`
4. **Tournament Leaves**: `POST /api/tournaments/:id/leave`
5. **Admin Tournament Deletion**: `DELETE /api/admin/tournaments/:id`
6. **Clan Leaves**: `POST /api/clans/:id/leave`
7. **Clan Leadership Transfer**: `POST /api/clans/:id/transfer-leadership`
8. **Message/DM Persistence**: Direct messages persisting across db loads / operations
9. **Chat Request Flow & Read Status**: `POST /api/messages/accept/:userId`, `/api/messages/hide/:userId`, read status only after accept.

We will partition tests into 4 tiers to achieve >=104 test cases:
- **Tier 1 (Feature Coverage)**: >=45 tests. Validates the happy paths for all 9 features with various normal inputs.
- **Tier 2 (Boundary & Corner Cases)**: >=45 tests. Validates edge cases (e.g., negative deposit amounts, zero fee tournament joins, leaving a tournament that started, leaving clan as sole member vs with members, self transfer of clan leadership, non-member transfer, message requests with non-existent users, blocked users, double accepts).
- **Tier 3 (Cross-Feature Combinations)**: >=9 tests. Validates feature interactions (e.g., depositing wallet money then joining a tournament; joining a tournament, leaving a tournament, verifying correct balance; transferring leadership of a clan then leaving the clan; sending a DM to a first-time contact, Accept/Hide, and checking read state).
- **Tier 4 (Real-World Application Scenarios)**: >=5 tests. Realistic user workflows.

## Proposed Integration Test Script Architecture

The integration test script `backend/tests/integration.js` will:
1. Spawn the Express app locally. It will set `MOCK_DB=true`, `PORT=5001`, and `JWT_SECRET=testsecret`.
2. Pre-seed users, tournaments, and clans directly in `mock-db.json` before starting the server, and reload/cleanup database between runs.
3. Execute tests sequentially, writing outputs to console.
4. Exit with code 0 if all pass, or code 1 if any fails.
