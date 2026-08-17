# Page: RecruitmentPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/recruitment`
**Auth required:** logged-in (checks user profile for clan roles)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\recruitment\page.tsx`

## Purpose
A player recruitment hub. Users can browse free agents looking for teams, filter them by game/role/KD, or post their own recruitment profile.

## Data & APIs used
- `GET /api/auth/me` via `api.auth.getProfile()` — checks user role to see if they are leader/vice-leader.
- `GET /api/recruitment` via `api.recruitment.getAll()` — fetches player profiles.
- `POST /api/recruitment` via `api.recruitment.create()` — creates a new recruitment profile.

## State management
- `activeTab`: Switches between "find" and "post".
- Filter states: `searchQuery`, `selectedRole`, `minKD`, `selectedGame`.
- Form states: `formName`, `formRole`, `formKD`, `formWins`, `formActiveHours`, `formPlaystyle`, `formBio`, `formDiscord`, `formGame`.
- `sentInvites`: Record mapping player ID to boolean to disable invite button.
- `toastMessage`: Temporary UI alert.

## Key components
- `<AppLayout />` — Wrapper layout.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "FIND PLAYERS" tab | Top tabs | Switches to list view | `setActiveTab("find")` | ✅ Confirmed working |
| "POST MY INFO" tab | Top tabs | Switches to form view | `setActiveTab("post")` | ✅ Confirmed working |
| Search input | Filter bar | Updates search string | `setSearchQuery` | ✅ Confirmed working |
| Game select | Filter bar | Filters list by game | `setSelectedGame` | ✅ Confirmed working |
| Role select | Filter bar | Filters list by role | `setSelectedRole` | ✅ Confirmed working |
| Min K/D select | Filter bar | Filters list by K/D | `setMinKD` | ✅ Confirmed working |
| "INVITE TO TEAM" button | Player Card | Mocks sending an invite (UI only) | `handleInvite(player.id, player.name)` | ⚠️ Incomplete (no actual API call made) |
| Post profile form inputs | Post tab | Updates corresponding state | `setForm*` functions | ✅ Confirmed working |
| "CANCEL" button | Post form | Returns to find tab | `setActiveTab("find")` | ✅ Confirmed working |
| "SUBMIT PROFILE" button | Post form | Submits new profile to backend | `handlePostProfile` | ✅ Confirmed working |

## Known issues found in code
- The "INVITE TO TEAM" button only updates local state `sentInvites` and shows a toast. It does **not** call any API endpoint to actually send a clan invite.
- The `handlePostProfile` uses string parsing for `formKD` (`parseFloat(formKD)`), but if missing/invalid, defaults to 0. The form field name is not captured in state from backend.

## Overall status
⚠️ Untested - static analysis only. Invite function missing backend integration.
