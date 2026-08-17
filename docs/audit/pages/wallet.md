# Page: Wallet
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/wallet`
**Auth required:** Yes - All authenticated users

## 1. Overview
The Wallet page allows users to view their current balance (deposits and winnings), view recent transaction history, add funds (deposits) via UPI, and withdraw their winnings to a bank account or UPI ID.

## 2. Interactive Elements & Actions
- **Tab Toggles ("Deposit" / "Withdraw")**: Switches the view between adding funds and withdrawing winnings. Handled strictly via local state `activeTab`.
- **Predefined Amount Buttons (₹100, ₹200, ₹500, ₹1000)**: Quickly populates the deposit amount input field.
- **Deposit Amount Input**: A manual number input field to set the desired deposit amount.
- **Promo Code Input**: Allows the user to enter a promotional code before depositing.
- **"Proceed to Pay" Button**: Initiates the deposit flow. Calls `api.wallet.requestDeposit(val)` with the specified amount, which returns an order ID and UPI details.
- **"Verify Deposit" Button**: Submits the UPI transaction ID (and optionally a screenshot base64) to finalize the deposit. Calls `api.wallet.confirmDeposit(depositData.requestId, { upiId, screenshot })`.
- **Withdrawal Amount Input**: Manual number input for the desired withdrawal amount.
- **Withdrawal Method Radio Buttons ("Bank Transfer" / "UPI")**: Toggles the required withdrawal input fields.
- **Bank Details Form Inputs**: Fields for Bank Name, Account Number, IFSC Code, and Account Holder name (visible if Bank Transfer is selected).
- **UPI ID Input**: Field for UPI ID (visible if UPI is selected).
- **"Request Withdrawal" Button**: Submits the withdrawal request. Calls `api.wallet.withdraw({ amount, bankName, accountNumber, ifscCode, accountHolder, upiId: withdrawUpi })`.
- **"Screenshot / Upload" Hidden Input**: Captures the payment screenshot as base64 for deposit verification.
- **"Cancel" Button in Deposit Flow**: Cancels the pending deposit action and resets the form.

## 3. Data Fetching
- **Balance Data**: Fetched on mount (and polled every 10s via `useLiveData`) calling `api.wallet.getBalance()`.
- **User Profile**: Refreshed after a successful withdrawal using `api.auth.getProfile()` to synchronize the updated balance.
- **Transaction History**: Handled by passing `history` array down, though the page relies on the `wallet` data returned from `api.wallet.getBalance()`.

## 4. Notable Findings / Issues
- ⚠️ The promo code input is present in the UI and bound to `promoCode` state, but it is currently not passed in the `api.wallet.requestDeposit` call, rendering promo codes non-functional.
- ✅ The deposit workflow correctly enforces a two-step process: requesting the deposit and then explicitly confirming it with the UPI transaction ID.
- ✅ Client-side validation is present (e.g. checking minimum withdrawal amounts and validating IFSC formats via regex).
- ⚠️ `wallet.transactions` history rendering relies on properties like `t.description` and `t.status`, but there's no pagination implemented for users with a large number of transactions.
