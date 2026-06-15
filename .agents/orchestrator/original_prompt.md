# Original User Request

## Initial Request — 2026-06-16T04:25:54Z

Verify, test, and fix all pages, buttons, user accounts, and backend/wallet transactions on the ARENA X esports platform, and integrate Razorpay for wallet deposits.

Working directory: `/home/noob/Downloads/ARENA-X`
Integrity mode: development

## Requirements

### R1. Razorpay Integration
- Integrate Razorpay payment gateway on the backend using the official `razorpay` SDK.
- Create an API route `POST /api/users/wallet/razorpay/order` to generate a Razorpay order.
- Create an API route `POST /api/users/wallet/razorpay/verify` to verify the webhook/signature and credit the user's wallet balance upon successful payment.
- Integrate the Razorpay Checkout script on the frontend (`frontend/app/wallet/page.tsx`) to allow users to load the checkout modal, enter details, and complete payment.

### R2. Frontend Verification & Bug Fixing
- Scan and verify all Next.js pages (Dashboard, Clans, Tournaments, Wallet, Admin, Messages, Communities, Settings, etc.) for runtime or rendering errors.
- Ensure all images handle empty or missing source strings safely with custom initials-based fallbacks.
- Verify all buttons, links, and forms perform correct actions and validate inputs properly.

### R3. Wallet & Transaction Integrity
- Verify entry fee deductions work synchronously upon registering for tournaments.
- Verify entry fee refunds work synchronously upon leaving a tournament or if an admin deletes the tournament.
- Ensure transactions are properly logged in the `WalletTransaction` collection.

### R4. Chat & Message Request Flows
- Verify direct messages persist across logouts and page refreshes.
- Verify first-time contacts show as "Requests" with Accept/Hide buttons.
- Ensure messages only mark as read (blue checkmarks) after the request is accepted.

## Acceptance Criteria

### Payments
- [ ] Razorpay checkout successfully opens on clicking "Deposit" in the wallet page.
- [ ] Backend verification route correctly computes signature, updates MongoDB walletBalance, and logs transaction.

### Pages & Visuals
- [ ] All pages render correctly on the dev server with zero crashes.
- [ ] No image elements display broken placeholders or runtime warnings.

### Automation & Testing
- [ ] Automated integration tests for wallet deposit, tournament joins, clan leave/transfer, and DM request flows pass successfully.

## Follow-up — 2026-06-15T22:59:46Z

Hello Orchestrator, the user has explicitly requested to skip the Razorpay payment gateway integration for now (they will provide the API credentials later). Please update PROJECT.md and the project milestones to remove the Razorpay backend/frontend integration tasks. Focus instead on testing and verifying the existing mock wallet deposit/withdrawal flows, along with the rest of the application verification milestones. I have updated ORIGINAL_REQUEST.md and the original_prompt.md files to reflect this change.
