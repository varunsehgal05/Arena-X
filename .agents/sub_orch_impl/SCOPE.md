# Scope: Implementation Verification and Frontend Fixes

## Architecture
- **Backend (Express/Node.js)**: REST APIs, MongoDB with local mock setup (mongoose-mock.js).
- **Frontend (Next.js)**: Custom UI components, page routes.
- **Shared Interfaces**:
  - `User`: contains `walletBalance`, `acceptedChats`, etc.
  - `Tournament`: contains `entryFee`, `teams.players`, etc.
  - `WalletTransaction`: contains `user`, `type`, `amount`, `reference`, `status`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 2 | Mock Wallet Verification | Verify functioning of existing mock wallet deposit and withdrawal endpoints. | None | PLANNED |
| 3 | Frontend Fixes & Fallbacks | Audit Next.js pages, ensure empty/missing images use initials fallback. | None | PLANNED |
| 4 | Wallet & Database Integrity | Sync fee deduction on tournament join; refund on leave/delete; WalletTransaction logging. | M2 | PLANNED |
| 5 | Chat Request Flows | DM persistence, first-time contact Request with Accept/Hide, mark read after accept. | None | PLANNED |
| 6 | E2E Integration & Hardening | Poll for TEST_READY.md, run integration test suite, run Forensic Auditor. | M2, M3, M4, M5 | PLANNED |

## Interface Contracts
- **Mock Wallet Endpoints**:
  - `POST /api/users/wallet/deposit` -> Mock deposit
  - `POST /api/users/wallet/withdraw` -> Mock withdraw
- **Chat Request Flows**:
  - `GET /api/messages/channels` -> Returns chat partners with `isRequest`, `isAccepted`, etc.
  - `POST /api/messages/accept/:userId` -> Accept request, marks unread messages as read.
  - `POST /api/messages/hide/:userId` -> Hides/ignores request.
