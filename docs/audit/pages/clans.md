# Page: Clans List
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/clans`
**Auth required:** none (public viewing), logged-in required to create. Email verification explicitly checked.
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\clans\page.tsx`

## Purpose
A discovery directory for clans. Users can browse, search, and filter clans based on game and recruitment status.

## Data & APIs used
- `GET /clans` — Fetches the list of all clans via `api.clans.getAll()`.
- `GET /auth/me` — Fetches the current user profile (used to verify email status before allowing clan creation).

## State management
- `search` (string) — Search bar input.
- `filter` ("all" | "recruiting") — Clan recruitment toggle.
- `selectedGame` (string) — Game dropdown.
- `clans` (array) — Main data store.
- `currentUser` (object) — User context.

## Key components
- `<AppLayout />` — Standard layout wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Create Clan" Button | Header | Nav / Alert | Alerts if email unverified, otherwise links to `/clans/create` | ✅ Verified |
| Search Bar | Filters | Search | Updates `search` state | ✅ Verified |
| Game Select | Filters | Filter by Game | Updates `selectedGame` state | ✅ Verified |
| Recruiting Toggle | Filters | Filter Recruiting | Updates `filter` state | ✅ Verified |
| Clan Cards | Main List | Navigation | Links to `/clans/[id]` | ✅ Verified |

## Known issues found in code
- In-memory search & filter: Similar to tournaments, the filtering is done locally against the `clans` state array. This will degrade if the backend returns thousands of clans.
- The UI triggers an ugly `alert("Verification Required: ...")` if the user's email is not verified, instead of a nice custom modal/toast.

## Overall status
✅ Confirmed working (Static analysis)
