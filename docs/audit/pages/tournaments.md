# Page: Tournaments List
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/tournaments`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\tournaments\page.tsx`

## Purpose
Displays a list of tournaments filtered by game, mode, and status. Serves as the primary entry point for users looking to discover and join tournaments. If no game is selected, it first shows a game selection screen.

## Data & APIs used
- `GET /tournaments` via `api.tournaments.getAll()` — Fetched continually on a 30-second interval via a custom `useLiveData` hook to pull live tournaments.

## State management
- Uses React local state (`useState`) for `selectedGame`, `hoveredGame`, `mode`, `status`, `search`, and `now`.
- The `useLiveData` custom hook fetches and caches the tournaments list.

## Key components
- `<LobbyCountdown />` — Small component that calculates and renders a live countdown timer until a tournament's start time (`startsAt`).
- `<AppLayout />` — Standard layout wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Host Tournament" Link | Header / Game Selection | Navigation | Links to `/tournaments/create` | ✅ Verified |
| Game Cards | Game Selection Screen | Select Game | Sets `selectedGame` state (Only CODM is clickable, others are visually disabled) | ✅ Verified |
| Breadcrumb Back Button | Filter View Header | Reset Filters | Resets `selectedGame`, `mode`, `status`, `search` | ✅ Verified |
| Search Input | Filter View | Search | Updates `search` state | ✅ Verified |
| Mode Filter Tabs | Filter View | Filter by Mode | Updates `mode` state | ✅ Verified |
| Status Filter Tabs | Filter View | Filter by Status | Updates `status` state | ✅ Verified |
| Tournament Cards | Main List | Navigation | Links to `/tournaments/[id]` | ✅ Verified |

## Known issues found in code
- Hardcoded restriction: Currently only `CODM` is clickable on the game selection screen. Other games are marked as "Coming Soon" and cannot be clicked.
- In-memory search & filter: Search and filtering happen entirely client-side against the fetched array. This might scale poorly if the `GET /tournaments` payload grows large over time.
- Uses `useLiveData` which sets a 30s polling interval—potentially inefficient compared to websockets for "live" data.

## Overall status
✅ Confirmed working (Static analysis)
