# Page: Dashboard
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/dashboard`
**Auth required:** logged-in (checks user profile availability)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\dashboard\page.tsx`

## Purpose
The central hub for authenticated users, showing performance metrics, active schedules, wallet balance, active tournaments, clan info, and notifications.

## Data & APIs used
- `GET /api/auth/me` — Fetches the user profile and stats. Polled every 30s.
- `GET /api/tournaments` — Fetches all tournaments. Polled every 30s.
- `GET /api/notifications` — Fetches notifications for the user. Polled every 15s.
- `GET /api/users/leaderboard` — Fetches the global leaderboard. Polled every 60s.
- `GET /api/users/wallet` — Fetches the user's wallet balance and transactions. Polled every 30s.
- `GET /api/scrims` — Fetches active scrim matches. Polled every 30s.
- `GET /api/users/me/matches` — Fetches user's match history. Polled every 60s.
- `POST /api/tournaments/:id/leave` — Leaves a tournament. Fires when canceling a registration.

## State management
- Extensively uses custom `useLiveData` hook to fetch and periodically poll backend APIs.
- Local state to manage modal visibilities: `winsModalOpen`, `earningsModalOpen`, `playedModalOpen`.
- Uses `useMemo` for derived states like `eloHistoryData`, `winsSparkline`, `matchesToday`, `registrations`.

## Key components
- `<AppLayout />` — Wrapper component for navigation/layout.
- `Recharts` (`AreaChart`, `LineChart`) — Renders sparklines and ELO progression graphs.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Join Tournament" Button | Top Welcome area | Routes to tournaments page | `<Link href="/tournaments">` | ✅ |
| "Find Scrim" Button | Top Welcome area | Routes to scrims page | `<Link href="/scrims">` | ✅ |
| "Tournament Wins" Card | Stats Row | Opens Wins modal | `setWinsModalOpen(true)` | ✅ |
| "Total Earnings" Card | Stats Row | Opens Earnings modal | `setEarningsModalOpen(true)` | ✅ |
| "Tournaments Played" Card | Stats Row | Opens Played modal | `setPlayedModalOpen(true)` | ✅ |
| "Cancel" Button | Active Schedule items | Leaves tournament | `handleCancelRegistration()` | ✅ |
| "View All" (Tournaments) | Active Tournaments | Routes to tournaments list | `<Link href="/tournaments">` | ✅ |
| Tournament Card (Active) | Active Tournaments | Routes to specific tournament | `<Link href="/tournaments/:id">` | ✅ |
| "Full Board" | Monthly Leaderboard | Routes to leaderboard | `<Link href="/leaderboard">` | ✅ |
| "See all" | Notifications | Routes to notifications page | `<Link href="/notifications">` | ✅ |
| Clan Card | My Clan Widget | Routes to clan page | `<Link href="/clans/:id">` | ✅ |
| "Find Clan" Button | My Clan Widget | Routes to clans page | `<Link href="/clans">` | ✅ |
| Quick Actions (Scrim, Wallet, Report, Support) | Quick Actions Widget | Routes to respective pages | `<Link>` components | ✅ |
| "Close (X)" Button | Modals | Closes the open modal | `setModalOpen(false)` | ✅ |

## Known issues found in code
- The ELO Progression chart relies on a mocked array (`eloHistoryData`) derived purely from the user's current ELO score, faking historical progression by simply subtracting values.
- Sparklines for Wins, Earnings, and Tournaments also rely on fabricated arrays (e.g., `Math.round(winsCount * 0.2)`) rather than real historical data points.
- If the user has no clan, the clan ID falls back to string parsing issues depending on how backend populates the clan field (though gracefully handled).

## Overall status
⚠️ Untested - static analysis only
