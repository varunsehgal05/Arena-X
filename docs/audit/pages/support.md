# Page: SupportPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/support`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\support\page.tsx`

## Purpose
A support center featuring Frequently Asked Questions (FAQ) and a contact form for users to reach out to the platform administration.

## Data & APIs used
- None (Contact form does not hit an actual backend API endpoint).

## State management
- `open` (number | null) — tracks which FAQ accordion is currently expanded.
- `formSent` (boolean) — tracks if the contact form has been submitted.

## Key components
- `<PublicLayout />` — Wrapper layout for public pages.
- `motion.div` — Animations for expanding/collapsing FAQ items and displaying success state.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Social Links | Top | Navigates to Discord/Twitter/Email | `href` attributes | ✅ Confirmed working (Discord/Twitter links are `#`) |
| FAQ items | FAQ Section | Toggles answer visibility | `setOpen(open === i ? null : i)` | ✅ Confirmed working |
| Contact Inputs | Contact Form | Allows text entry | Native HTML behavior (no state bounds) | ⚠️ Unbound (not saved to React state) |
| "Send Message" | Contact Form | Triggers success UI state | `setFormSent(true)` | ❌ Fake implementation (no API call made) |
| "Send Another" | Success UI | Resets to form | `setFormSent(false)` | ✅ Confirmed working |

## Known issues found in code
- The Contact Us form does not bind input values to any React state and does not call any backend endpoint. Clicking "Send Message" immediately simulates success without sending any data.
- Discord and Twitter links are mock links (`href="#"`).

## Overall status
⚠️ Untested / Incomplete - static analysis only. Contact form is a non-functional mock.
