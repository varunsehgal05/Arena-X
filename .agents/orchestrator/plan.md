# Execution Plan: ARENA X Verification and Payments Integration

We will follow the Project Pattern and run a dual track approach:
- Track A: E2E Testing Track (Milestone 1). Starts in parallel. Writes test infrastructure and scripts.
- Track B: Implementation Track (Milestones 2-7). Executed step-by-step using Explorer -> Worker -> Reviewer -> Challenger -> Auditor iteration loop.

## Decomposition & Dependencies
1. **Milestone 1: E2E Test Suite**: Establish test runner, integration test scenarios. (Opaque-box testing of Wallet deposits, Tournament registration fee debit/credit on join/leave/delete, Clan operations, and DM Chat request lifecycle).
2. **Milestone 2: Razorpay Backend**: Add `razorpay` npm SDK, create `/api/users/wallet/razorpay/order` and `/api/users/wallet/razorpay/verify` endpoints.
3. **Milestone 3: Razorpay Frontend**: Wire Checkout modal script in Wallet page, connect payload to verification endpoint, refresh transactions.
4. **Milestone 4: Frontend Fixes**: Audit and repair Next.js page rendering crashes, missing image placeholder fallbacks, and validate all form submissions.
5. **Milestone 5: Wallet Integrity**: Audit database transactions for joins, leaves, and admin deletions.
6. **Milestone 6: Chat Flows**: Verify message requests Accept/Hide flows and blue checkmarks logic.
7. **Milestone 7: Integration Pass**: Ensure all tests run, resolve regressions, verify under adversarial conditions.

## Next Steps
1. Create the working directories for the tracks.
2. Spawn the E2E Testing Orchestrator (Track A) in `.agents/sub_orch_e2e/`.
3. Spawn the first Implementation milestone worker to copy PROJECT.md to the project root so it is visible globally.
4. Orchestrate the rest of the implementation milestones.
