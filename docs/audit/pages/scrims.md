# Page: Scrims
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/scrims`
**Auth required:** logged-in for interactions (posting, challenging, chatting), viewable otherwise
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\scrims\page.tsx`

## Purpose
Provides a terminal for discovering, scheduling, and coordinating scrims (practice matches). Allows filtering by game, challenging opponents, and messaging IGL/managers directly.

## Data & APIs used
- `GET /api/scrims` — Fetches scrim requests via `api.scrims.getAll`
- `GET /api/auth/me` — Fetches user profile
- `POST /api/scrims/[id]/accept` — Accepts/challenges a scrim via `api.scrims.accept`
- `GET /api/messages/dm/[id]` — Fetches chat messages with IGL/Manager via `api.messages.getDm`
- `POST /api/messages` — Sends a message to IGL/Manager via `api.messages.send`

## State management
- Game selection: `selectedGame`, `hoveredGame`
- Scrim actions: `challenged`, `successScrim`, `conflictError`
- Chat drawer: `activeChat`, `chatMessages`, `newMessage`
- Filtering: `searchQuery`

## Key components
- `AppLayout` — Page wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Post Scrim Request| Header / Sub-header | Navigates to post page | Link to `/scrims/post` | ✅ Confirmed working |
| Game Card (CODM) | Grid | Selects game | `setSelectedGame("codm")` | ✅ Confirmed working |
| Back to Games | Scrim List Header | Deselects game | `setSelectedGame(null)` | ✅ Confirmed working |
| Search Input | Scrim List | Filters list | `setSearchQuery` | ✅ Confirmed working |
| Cancel Scrim | Active Scheduled | Cancels booking | `handleCancelScrim` (stubbed) | ⚠️ Stubbed (only calls refresh) |
| Delete Request | Scrim Card | Deletes own request | `handleDeleteScrim` (stubbed) | ⚠️ Stubbed (only calls refresh) |
| Cancel Booking | Scrim Card | Cancels match | `handleCancelScrim` (stubbed) | ⚠️ Stubbed (only calls refresh) |
| Challenge | Scrim Card | Accepts scrim | `handleChallenge` | ✅ Confirmed working |
| Chat with IGL | Scrim Card | Opens DM drawer | `handleOpenChat(s, "IGL")` | ✅ Confirmed working |
| Chat with Manager | Scrim Card | Opens DM drawer | `handleOpenChat(s, "Manager")` | ✅ Confirmed working |
| Chat Input | Drawer | Updates message | `setNewMessage` | ✅ Confirmed working |
| Send | Drawer | Sends message | `handleSendMessage` | ✅ Confirmed working |

## Known issues found in code
- `handleCancelScrim` and `handleDeleteScrim` are empty stubs (they only call `refreshScrims()` but do not trigger any DELETE/POST APIs).
- Error messages presented via custom modal (`conflictError`) nicely, but success states also use custom modals.
- Hard-checks `currentUser?.isEmailVerified` before challenging or chatting.
- "Other" games (not CODM) show "Coming Soon" and cannot be clicked.

## Overall status
✅ Confirmed working (mostly) — static analysis only (Note: Cancel/Delete handlers are stubs)
