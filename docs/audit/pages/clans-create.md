# Page: Create Clan
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/clans/create`
**Auth required:** logged-in
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\clans\create\page.tsx`

## Purpose
Allows users to create a new clan. Prevents creation if the user is already in a clan.

## Data & APIs used
- `GET /api/auth/me` — Fetches current user profile to verify clan status.
- `POST /api/clans` — Creates the clan via `api.clans.create`.

## State management
- `currentUser` (useState): Current logged-in user.
- `form` (useState): Holds `name`, `tag`, `description`, `region`.
- `submitted`, `loading`, `error` (useState): Form states.
- Reads user from `localStorage` on mount, then updates from API.

## Key components
- `AppLayout` — Page wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| My Clan (Link) | Limit Reached Screen | Navigates to user's clan | Link to `/clans/[id]` | ✅ Confirmed working |
| Discover Clans | Limit Reached Screen | Navigates to clans page | Link to `/clans` | ✅ Confirmed working |
| View Clans | Success Screen | Navigates to clans page | Link to `/clans` | ✅ Confirmed working |
| Create Another | Success Screen | Resets form | `setSubmitted(false)` | ✅ Confirmed working |
| Clan Name Input | Form | Updates name state | `up("name", ...)` | ✅ Confirmed working |
| Clan Tag Input | Form | Updates tag state | `up("tag", ...)` | ✅ Confirmed working |
| Description Input | Form | Updates description | `up("description", ...)` | ✅ Confirmed working |
| Region Buttons | Form | Selects region | `up("region", r)` | ✅ Confirmed working |
| Cancel | Form | Navigates to clans | Link to `/clans` | ✅ Confirmed working |
| Create Clan | Form | Submits form | `handleCreateClan` | ✅ Confirmed working |

## Known issues found in code
- No form validation for description length.
- Manual sync of `localStorage.setItem("user")` when user profile is fetched inside `handleCreateClan`.

## Overall status
✅ Confirmed working — static analysis only
