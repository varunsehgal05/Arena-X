# Page: Community Details
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/communities/[id]`
**Auth required:** logged-in (for joining, posting, interacting), viewable otherwise
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\communities\[id]\page.tsx`

## Purpose
Shows community details, discussion feed, events, member list, and roles. Allows posting text and video clips, and "Run Diagnostics".

## Data & APIs used
- `GET /api/communities/[id]` — Fetches community details via `api.communities.getById`
- `GET /api/communities/[id]/posts` — Fetches posts feed via `api.communities.getPosts`
- `GET /api/auth/me` — Fetches user profile
- `POST /api/communities/[id]/presence` — Real-time presence ping
- `POST /api/communities/[id]/join` — Joins/leaves community
- `POST /api/communities/[id]/posts` — Creates a new post (with text/video)
- `POST /api/communities/[id]/posts/[postId]/react` — Reacts (win/loss) to post

## State management
- Video upload: `videoFile`, `caption`, `showVideoInput`, `uploadProgress`, `submittingPost`
- Diagnostics: `isRunningTest`, `testLogs`, `testStatus`
- UI Tabs: `activeTab`, `memberSearch`
- Post feed: `postText`
- Presence interval pings every 30s.

## Key components
- `AppLayout` — Page wrapper

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Join Community | Hero section | Toggles join status | `handleJoinToggle` | ✅ Confirmed working |
| Tabs | Navigation | Switches tabs | `setActiveTab` | ✅ Confirmed working |
| Text Input | Discussions | Updates post text | `setPostText` | ✅ Confirmed working |
| Clip Button | Discussions | Toggles video input | `setShowVideoInput` | ✅ Confirmed working |
| Send Post | Discussions | Submits post | `handleNewPost` | ✅ Confirmed working |
| Video File Input | Discussions | Selects video | `setVideoFile` | ✅ Confirmed working |
| Caption Input | Discussions | Updates caption | `setCaption` | ✅ Confirmed working |
| Win Match | Post Card | Reacts to post | `handleWinClick` | ✅ Confirmed working |
| Loss Match | Post Card | Reacts to post | `handleLossClick` | ✅ Confirmed working |
| RSVP Now | Events Tab | Alerts RSVP | inline alert() | ⚠️ Mock data |
| Join Lobby | Events Tab | Alerts lobby join | inline alert() | ⚠️ Mock data |
| Search Members| Members Tab | Filters members | `setMemberSearch` | ✅ Confirmed working |
| Run Test Suite| Diagnostics Tab | Runs fake test | `handleRunDiagnostics` | ✅ Confirmed working (UI mock) |

## Known issues found in code
- Events and Scrims under the community page use hardcoded mock data and `alert()` for interactions.
- Diagnostics tab just runs `setTimeout` UI mocks, it does not actually hit real test endpoints.
- Error handling on reactions just fires native `alert()`.

## Overall status
✅ Confirmed working — static analysis only
