# Milestone 2: Razorpay Backend - Explorer 2 Task

## Objective
Analyze the backend codebase and design a strategy for integrating the Razorpay payment gateway backend APIs.

## Requirements to Investigate
1. API Route: `POST /api/users/wallet/razorpay/order`
   - Should accept `{ "amount": <number> }` in body.
   - Headers: `Authorization: Bearer <token>`
   - Response: `{ "success": true, "data": { "id": "<order_id>", "amount": <amount_in_paise>, "currency": "INR" } }`
   - Uses Razorpay SDK to create an order.
2. API Route: `POST /api/users/wallet/razorpay/verify`
   - Headers: `Authorization: Bearer <token>`
   - Request: `{ "razorpay_order_id": "<id>", "razorpay_payment_id": "<id>", "razorpay_signature": "<sig>" }`
   - Response: `{ "success": true, "balance": <new_balance> }`
   - Verifies signature.
   - Updates `User`'s `walletBalance` in MongoDB.
   - Logs the transaction in the `WalletTransaction` collection (fields: `user`, `type` = 'deposit'?, `amount`, `description`, `reference` = payment/order id?, `status` = 'completed'?).
3. Local Mocking:
   - Check how Express backend connects to Mongoose / MongoDB.
   - Locate `mongoose-mock.js` and `mock-db.json` and check how they are used when `MOCK_DB=true`.
   - Ensure the implementation works with the mock setup (if used) and updates the database successfully.

## Expected Output
Provide a detailed report (`analysis.md` / `handoff.md`) with:
- Identified target files.
- Concrete design/strategy.
- Specific steps/logic for implementation.
- How to handle authentication, signature verification, and mock DB integration.
