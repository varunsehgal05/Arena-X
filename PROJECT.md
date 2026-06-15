# Project: ARENA X Verification and Payments Integration

## Architecture
- **Backend (Express/Node.js)**: REST APIs, connects to MongoDB (Mocked locally in dev mode using `mongoose-mock.js` and `mock-db.json` when `MOCK_DB=true`).
- **Frontend (Next.js)**: Tailwind CSS, custom UI components, React hooks for state.
- **Shared Interfaces**:
  - `User`: contains `walletBalance`, `acceptedChats`, `ignoredChats`, `blockedUsers`, etc.
  - `Tournament`: contains `entryFee`, `teams.players`, `status` ('open', 'live', etc.).
  - `Message`: contains `sender`, `recipient`, `clan`, `channel`, `read`.
  - `WalletTransaction`: contains `user`, `type`, `amount`, `description`, `reference`, `status`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | E2E Test Suite | Design and implement opaque-box integration tests for mock wallet deposits, tournaments, clans, and chat request flows. | None | IN_PROGRESS (Conv: 08e05726-b5bd-42e8-bf23-82d89dac41b5) |
| 2 | Frontend Fixes | Scan pages, add initials fallback for missing images, verify buttons and forms. | None | PLANNED |
| 3 | Wallet Integrity | Verify synchronous fee deductions/refunds (joins, leaves, admin deletions) and mock wallet deposit/withdraw actions. | M1 | PLANNED |
| 4 | Chat Flows | Verify direct messages persistence, request Accept/Hide logic, read status marking. | M1 | PLANNED |
| 5 | Integration Verification | Run and pass E2E test suite, perform adversarial hardening. | M1, M2, M3, M4 | PLANNED |

## Interface Contracts
### Chat Request Flows
- `GET /api/messages/channels` -> Returns list of chat partners with `isRequest`, `isAccepted`, `isIgnored`, `isBlocked`.
- `POST /api/messages/accept/:userId` -> Accept request, marks unread messages as read.
- `POST /api/messages/hide/:userId` -> Hides/ignores the chat request.
