# Page: Auth
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/auth`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\auth\page.tsx`

## Purpose
Provides user authentication flows including login, registration, Google OAuth, 2FA verification, and registration email OTP verification.

## Data & APIs used
- `POST /api/auth/login` — Sends user credentials to log in. Fires on "Sign In" button click.
- `POST /api/auth/google` — Custom fetch to send Firebase Google token/user data. Fires on "Continue with Google" success.
- `POST /api/auth/verify-2fa` — Sends 2FA code to verify user. Fires on "Verify Code & Login" button click.
- `POST /api/auth/register/send-email-otp` — Sends email OTP to user during registration. Fires on initial "Create Account" button click.
- `POST /api/auth/register` — Registers user with the provided OTP. Fires on "Verify Code & Register" button click.

## State management
- Local component states using `useState`: `tab` (login or register), `showPass` (toggle password visibility), `loading`, `error`, `success`.
- 2FA states: `require2FA`, `userId2FA`, `twoFactorCode`.
- Registration OTP states: `requireOtp`, `otpCode` (unused artifact), `emailOtpCode`.
- `useRef` hooks used for all input fields to retrieve values without strictly controlled components.

## Key components
- `<OTPInput />` — Reusable component to handle entering multi-digit OTP codes.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Sign In" Tab | Top tab bar | Switches to login view | `setTab("login")` | ✅ |
| "Register" Tab | Top tab bar | Switches to register view | `setTab("register")` | ✅ |
| Password Eye Icon | Password inputs | Toggles password visibility | `setShowPass(!showPass)` | ✅ |
| "Sign In" Button | Login form | Authenticates user | `handleLogin()` | ✅ |
| "Continue with Google" | Login form | Initiates Firebase Google Login | `handleGoogleLogin()` | ✅ |
| "Forgot password?" Link | Login form | Redirects user to password reset | `router.push('/auth/forgot-password')` | ✅ |
| "Verify Code & Login" | 2FA Form | Verifies 2FA token | `handleVerify2FA()` | ✅ |
| "Create Account" Button | Register form (step 1) | Sends OTP to email | `handleRegister()` | ✅ |
| "Verify Code & Register" | Register form (step 2) | Finalizes registration | `handleRegister()` | ✅ |
| "← Go back / Change details" | Register form (step 2) | Resets OTP step to edit info | `setRequireOtp(false)` | ✅ |
| "← Back to Home" Link | Bottom of page | Redirects to home page | `<Link href="/">` | ✅ |

## Known issues found in code
- There is a vestigial state variable `otpCode` designed to display the OTP on screen ("YOUR REGISTRATION OTP CODE (SHOWN FOR CONVENIENCE)"). It is initialized to an empty string but never updated, effectively rendering the debug feature invisible.
- Google Login uses a direct `fetch` call to `${API_BASE}/auth/google` instead of utilizing the centralized `apiFetch` wrapper found in `lib/api.ts`.

## Overall status
⚠️ Untested - static analysis only
