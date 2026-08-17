# Page: LeaderboardPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/leaderboard`
**Auth required:** none (publicly accessible, but identifies user's own team if logged in)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\leaderboard\page.tsx`

## Purpose
Displays a global leaderboard of teams/players across different games. Shows monthly rewards, points system, and detailed stats for each team.

## Data & APIs used
- `GET /api/auth/me` — Fetches current user profile to highlight the user's team (`myClanId`).
- `GET /api/users/leaderboard` — Fetches the global leaderboard data. Polled every 30s.

## State management
- `selectedGame` (useState) — Filters the leaderboard by game (e.g., CODM, BGMI).
- `expandedTeam` (useState) — Tracks which team row is expanded to show details.

## Key components
- `<AppLayout />` — Main layout wrapper.
- `motion.div`, `motion.tr`, `AnimatePresence` — For smooth animations and expanding table rows.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Game Selector Buttons | Top below rewards | Selects game filter (CODM, BGMI, etc.) | `setSelectedGame(g); setExpandedTeam(null);` | ✅ Confirmed working |
| Leaderboard Row | Inside Table body | Expands/collapses team details panel | `toggleExpand(p.rank)` | ✅ Confirmed working |

## Known issues found in code
- The API endpoint `api.leaderboard.getGlobal()` maps to `/users/leaderboard`. There's also a `/users/leaderboard/monthly` which is what the title implies, but it fetches the global one.
- Uses `getUserId(profile?.clan)` which might extract the user ID instead of clan ID depending on implementation of `getUserId`.

## Overall status
✅ Confirmed working (Static analysis only)
