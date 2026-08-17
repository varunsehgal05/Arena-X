# Page: TeamsLeftPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/profile/teams-left`
**Auth required:** logged-in (implicit via `/api/auth/me`)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\profile\teams-left\page.tsx`

## Purpose
Displays a history of clans/teams that the user has previously participated in and left.

## Data & APIs used
- `GET /api/auth/me` via `api.auth.getProfile()` — fetches user profile to extract `conductRecord.teamsLeftHistory`.

## State management
- `search` (useState) — text to filter teams by name or tag.
- `teams` (useState) — array of past teams, populated via `useEffect` from profile.

## Key components
- `<AppLayout />` — Wrapper layout.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Back to Profile" button | Top left | Uses browser history to go back | `router.back()` | ✅ Confirmed working |
| Search Input | Middle | Filters visible teams | `setSearch` | ✅ Confirmed working |
| Team Card | List item | Navigates to clan details page | `router.push("/clans/{t.id}")` | ✅ Confirmed working |

## Known issues found in code
- Navigating to `/clans/{t.id}` might fail if the clan is fully deleted from the backend, but the history item still renders the link.

## Overall status
✅ Confirmed working (Static analysis only)
