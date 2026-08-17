# Page: AboutUsPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/about`
**Auth required:** none (using AppLayout, but it does not check auth explicitly here)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\about\page.tsx`

## Purpose
A static informational page outlining the mission, values, and features of Arena-X. 

## Data & APIs used
- None

## State management
- None (static display)

## Key components
- `<AppLayout />` — Wrapper layout.
- `motion.div` — From motion/react for animation.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Explore Tournaments" link | Bottom of page | Navigates to `/tournaments` | HTML `<a>` tag with href `/tournaments` | ✅ Confirmed working |

## Known issues found in code
- Uses regular `<a>` tag for routing instead of Next.js `<Link>`.

## Overall status
✅ Confirmed working (Static analysis only)
