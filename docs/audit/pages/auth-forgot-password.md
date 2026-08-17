# Page: Auth Forgot Password
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/auth/forgot-password`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\auth\forgot-password\page.tsx`

## Purpose
Provides a multi-step workflow for users to reset their password via an email verification code.

## Data & APIs used
- `POST /api/auth/forgot-password` — Requests a reset code for the given email. Fires when submitting the first step.
- `POST /api/auth/reset-password` — Submits the new password with the received code. Fires in the final password input step.

## State management
- Local state for tracking the multi-step process: `step` ("email", "code", "newpass", "done").
- Status states: `loading`, `error`, `success`.
- Form data states: `email`, `resetCode`, `showPass`.
- `useRef` for tracking inputs, particularly the 6 individual OTP input boxes which also auto-focus via `useEffect`.

## Key components
None external (uses inline HTML elements for the code inputs).

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Send Reset Code" Button | Step 1 (Email) | Submits email to get code | `handleSendCode()` | ✅ |
| 6-digit Code Inputs | Step 2 (Code) | Captures code, auto-focuses | `handleCodeInput()`, `handleCodeKeyDown()` | ✅ |
| "Verify Code" Button | Step 2 (Code) | Validates code locally, moves to next step | `handleVerifyCode()` | ✅ |
| "Back to email" Button | Step 2 (Code) | Returns to Step 1 | Sets step to "email" | ✅ |
| Password Eye Icon | Step 3 (New Pass) | Toggles password visibility | `setShowPass(!showPass)` | ✅ |
| "Reset Password" Button | Step 3 (New Pass) | Submits new password | `handleResetPassword()` | ✅ |
| "Sign In Now" Button | Step 4 (Done) | Redirects to login | `router.push('/auth')` | ✅ |
| "Go to Dashboard" Button | Step 4 (Done) | Redirects to dashboard | `router.push('/dashboard')` | ✅ |
| "Back to Sign In" Link | Bottom of page | Redirects to login | `router.push('/auth')` | ✅ |

## Known issues found in code
- The "Verify Code" step (`handleVerifyCode`) only checks if the user entered exactly 6 digits locally. It does not hit an API to verify the code at this stage. If the code is wrong, the user will only find out after entering their new password and hitting "Reset Password".

## Overall status
⚠️ Untested - static analysis only
