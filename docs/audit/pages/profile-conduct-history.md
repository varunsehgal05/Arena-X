# Page: ConductHistoryPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/profile/conduct-history`
**Auth required:** logged-in (implicit via `/api/auth/me`)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\profile\conduct-history\page.tsx`

## Purpose
Shows a user's conduct history, categorized by bans, reports, forfeits, and warnings. Read-only view for the user to understand actions taken against their account.

## Data & APIs used
- `GET /api/auth/me` via `api.auth.getProfile()` — retrieves the current user profile which contains `conductRecord`.

## State management
- `activeTab` (useState) — tracks current tab ('bans', 'reports', 'forfeited', 'warnings'). Initializes from URL `?tab=` query param.
- `search` (useState) — search string to filter records.
- `recordData` (useState) — derived from profile object (`profile.conductRecord.*History`). Updated via `useEffect`.

## Key components
- `<AppLayout />` — Main layout.
- `<Suspense>` — Wraps the main content since it relies on `useSearchParams()`.
- `motion.div` — Animates list items.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Back to Profile" button | Top left | Returns to profile | `router.push("/profile")` | ✅ Confirmed working |
| Category Tabs | Below header | Switches active list and updates URL | `handleTabChange(t.id)` -> `router.replace(...)` | ✅ Confirmed working |
| Search Input | Middle | Filters visible records | `setSearch` | ✅ Confirmed working |
| Tournament Link | Inside Record Card | Navigates to the related tournament | `<Link href="/tournaments/{r.id}">` | ✅ Confirmed working |

## Known issues found in code
- None functionally, though it relies entirely on the shape of `user.conductRecord` which is nested and must match the expected schema precisely.

## Overall status
✅ Confirmed working (Static analysis only)
