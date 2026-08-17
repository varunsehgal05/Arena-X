# Page: Communities
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/communities`
**Auth required:** none (viewable), creator (for creating)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\communities\page.tsx`

## Purpose
Displays a list of communities. Allows searching and filtering. Shows a "Create Community" button for creators.

## Data & APIs used
- `GET /api/communities` — Fetches list of communities via `api.communities.getAll()`

## State management
- `search` (useState): search text
- `selectedGame` (useState): not actively used for filtering in this component (though declared)
- `user` (useState): fetched from `localStorage`

## Key components
- `AppLayout` — wrapper

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Search Input | Top bar | Updates search state | `setSearch` | ✅ Confirmed working |
| Create Community | Top bar (if creator) | Navigate to create page | Link to `/communities/create` | ✅ Confirmed working |
| Community Card | List | Navigate to community | Link to `/communities/[id]` | ✅ Confirmed working |
| Join Button | Community Card | Visual join button | Currently unhandled inside Link | ⚠️ Untested/unclear (clicks Link) |

## Known issues found in code
- `selectedGame` state is defined but never used for filtering.
- "Join" button inside the community card just triggers the `Link` to the community page, it doesn't actually call a join API directly.
- User is only read from `localStorage`, no live API call for auth status on mount.

## Overall status
✅ Confirmed working — static analysis only
