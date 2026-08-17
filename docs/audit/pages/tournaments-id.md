# Page: Tournament Detail
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/tournaments/[id]`
**Auth required:** logged-in (for interacting/joining), but viewing may be mostly public (with mocked fallback)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\tournaments\[id]\page.tsx`

## Purpose
Provides a detailed view of a specific tournament. Includes overview, bracket generation, team lists, rules, live streaming integration, chat, and tournament entry mechanisms.

## Data & APIs used
- `GET /auth/me` — Fetches current user profile on load.
- `GET /tournaments/[id]` — Fetches tournament details on load and on Pusher websocket events.
- `GET /tournaments/[id]/commentary-bookings` — Fetches bookings.
- `GET /users/creators/approved` — Fetches list of creators for booking.
- `POST /tournaments/[id]/book-commentary` — Sends a booking request to a creator.
- `POST /tournaments/commentary-bookings/[id]/accept` or `/reject` — Handlers for bookings.
- `POST /tournaments/[id]/join` — Registers the user/team to the tournament.
- `POST /tournaments/[id]/leave` — Withdraws from the tournament.
- `GET /messages/tournament/[id]` — Fetches public chat history.
- `GET /messages/dm/[id]` — Fetches private chat history with the host.
- `POST /messages` — Sends a message to the public channel or host DM.

## State management
- Extensive use of local `useState` for chat visibility, current active tab (`overview`, `teams`, `bracket`, `rules`), payment steps, and registration states.
- Mock state fallbacks: Relies on `global.mockUserState` and `global.mockTournamentState` if defined (likely for testing/storybooks).
- Uses `useMemo` for heavy bracket generation logic.
- Websocket (Pusher) state updates to auto-refresh tournament details.

## Key components
- `<LobbyCountdown />` — Handles live countdown.
- Bracket generation logic — Dynamically renders tree-based bracket matches depending on `maxTeams` if backend matches array isn't populated.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Cancel Request" | Top Pending Alert | Cancel Tournament | Native `confirm` -> redirect to `/tournaments` | ⚠️ No API call |
| Tabs | Navigation Bar | Switch Tabs | Sets `activeTab` | ✅ Verified |
| "Watch Here" | Overview Tab (Live) | Toggle Stream | Sets `showWatchHere` (embeds Youtube) | ✅ Verified |
| "Join Tournament" | Sidebar / Overview | Join | `handleRegister` -> triggers Payment Modal or joins | ✅ Verified |
| "Withdraw" | Sidebar / Overview | Leave | `handleWithdraw` -> API leave call | ✅ Verified |
| Payment Submission | Payment Modal | Confirm Payment | `handlePaymentSubmit` -> `startPaymentProcessing` -> API join | ✅ Verified |
| Send Message | Chat window | Send Chat | `handleSendMessage` -> `POST /messages` | ✅ Verified |
| Send Booking | Creator Modal | Send Booking | `handleSendBooking` -> `POST /tournaments/[id]/book-commentary` | ✅ Verified |

## Known issues found in code
- Cancel Tournament Request just triggers a `confirm()` prompt and navigates away without making an API DELETE/PATCH call to actually cancel it on the backend.
- Mock state fallbacks check `global` objects which is non-standard for production React components (looks like test/preview code).
- Complex custom Bracket generator runs entirely on the client-side (`useMemo`) if matches are not provided. Hardcoded pseudo-random seeds used for generating brackets.

## Overall status
⚠️ Mixed - Heavy logic embedded in client-side; "Cancel Request" lacks backend connection.
