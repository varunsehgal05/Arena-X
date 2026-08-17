# Page: Root (Home)
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\page.tsx`

## Purpose
The landing page and primary marketing showcase for the Arena-X platform. Highlights live stats, trending tournaments, top clans, and features.

## Data & APIs used
- `GET /api/tournaments` — Fetches all tournaments to calculate prize pools and show trending tournaments. Polled every 30s.
- `GET /api/clans` — Fetches all clans to show the top clans leaderboard. Polled every 60s.
- `GET /api/users/leaderboard` — Fetches global leaderboard to show top teams/players. Polled every 60s.
- `GET /api/auth/me` — Fetches current user to toggle auth buttons in the navbar. Polled every 60s.

## State management
- Relies heavily on the `useLiveData` hook to pull active global state data for tournaments, clans, leaderboards, and user profiles.
- Leverages Framer Motion variants for highly interactive viewport-based entrance animations.

## Key components
- No specific internal extracted components used for business logic, relies strictly on Framer Motion wrappers.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Nav Logo | Navbar | Navigates to home | `<Link href="/">` | ✅ |
| "Tournaments", "Clans", "Creators", "Rankings" | Navbar | Routes to respective pages | `<Link>` elements | ✅ |
| "Dashboard" Button | Navbar (Logged In) | Routes to dashboard | `<Link href="/dashboard">` | ✅ |
| "Log In" / "Join Free" | Navbar (Logged Out) | Routes to auth page | `<Link href="/auth">` | ✅ |
| "Start Competing" Button | Hero | Routes to auth page | `<Link href="/auth">` | ✅ |
| "View Tournaments" Button | Hero | Routes to tournaments | `<Link href="/tournaments">` | ✅ |
| "View All" (Tournaments) | Trending Tournaments | Routes to tournaments | `<Link href="/tournaments">` | ✅ |
| Tournament Cards | Trending Tournaments | Routes to specific tournament | `<Link href="/tournaments/:id">` | ✅ |
| "View All" (Clans) | Top Clans | Routes to clans page | `<Link href="/clans">` | ✅ |
| Clan Cards | Top Clans | Routes to specific clan | `<Link href="/clans/:id">` | ✅ |
| "Full Board" | Top Teams | Routes to leaderboard | `<Link href="/leaderboard">` | ✅ |
| "Create Free Account" | Bottom CTA | Routes to auth | `<Link href="/auth">` | ✅ |
| Footer links | Footer | Assorted routing | `<Link>` mappings | ✅ |

## Known issues found in code
- The "Prize Pool Paid" statistic simply sums `prizePool` across all tournaments returned by the API, which might inadvertently include upcoming un-played tournaments depending on backend filters.
- Some fallback URL links in the Footer component are mapped to `#` (e.g. if the title is not specifically matched).

## Overall status
⚠️ Untested - static analysis only
