# Scope: E2E Integration Test Suite

## Architecture
- **Test Entry Point**: A standalone Node.js script in `backend/tests/integration.js`.
- **Test Runner Strategy**: The script will run as a standalone runner utilizing Node.js's native `assert` module and modern `fetch` APIs. It will:
  1. Boot the backend Express app on an ephemeral port (e.g. port 5001) in mock database mode (`MOCK_DB=true`).
  2. Backup any existing `mock-db.json` file.
  3. Pre-seed the database by writing directly to `mock-db.json` or invoking seeding methods.
  4. Perform REST API requests using JWT bearer authorization headers.
  5. Validate HTTP responses, status codes, database documents, and transaction logs.
  6. Disband/shutdown the server and restore the backed up database.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Test Infra & Strategy | Design test infrastructure in `TEST_INFRA.md`. Outlines feature coverage catalog and Tiers 1-4 test cases. | None | PLANNED |
| 2 | Test Runner & Auth Setup | Create `backend/tests/integration.js` boilerplate. Implement Express server spawning, port selection, db backup/restore, user registration, and authentication helpers. Update `backend/package.json` script. | M1 | PLANNED |
| 3 | Wallet Deposits & Transactions | Write test cases for mock wallet deposits/withdrawals: POST `/api/users/wallet/deposit` and POST `/api/users/wallet/withdraw` (credits/debits wallet, writes `WalletTransaction`). | M2 | PLANNED |
| 4 | Tournaments & Clans | Write test cases for Tournament joins, leaves, admin deletion (verify refunds and transaction logs); and Clan leaves & leadership transfer. | M2 | PLANNED |
| 5 | Chat & DM Request Flows | Write test cases for DM persistence across login/logouts, DM first-time requests (Accept/Hide), and read status marking (only after request accept). | M2 | PLANNED |
| 6 | Verification, Hardening & Audit | Execute integration tests against the codebase, debug and fix errors, generate `TEST_READY.md`, and execute the Forensic Auditor step for final verification. | M3, M4, M5 | PLANNED |

## Interface Contracts
- **Auth**: `POST /api/auth/register` (takes name, username, email/phone, password; returns token).
- **Wallet Deposit**: `POST /api/users/wallet/deposit` (takes amount, returns success and updated balance).
- **Wallet Withdraw**: `POST /api/users/wallet/withdraw` (takes amount, returns success and updated balance).
- **Tournaments**: `POST /api/tournaments/:id/join`, `POST /api/tournaments/:id/leave`, and `DELETE /api/admin/tournaments/:id`.
- **Clans**: `POST /api/clans/:id/leave`, `POST /api/clans/:id/transfer-leadership` (takes `newLeaderId`).
- **Chat Requests**: `GET /api/messages/channels`, `POST /api/messages/accept/:userId`, `POST /api/messages/hide/:userId`.
