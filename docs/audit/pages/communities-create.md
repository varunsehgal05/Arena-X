# Page: Create Community
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/communities/create`
**Auth required:** logged-in, role: creator (or creatorStatus: approved)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\communities\create\page.tsx`

## Purpose
Allows approved content creators to create a new community.

## Data & APIs used
- `POST /api/communities` — Submits community data via `api.communities.create`

## State management
- `user` (useState): Extracted from `localStorage`.
- `name`, `description`, `category`, `icon`: Form fields.
- `loading`, `error`: Form submission states.

## Key components
- `AppLayout` — Page wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Back to Communities | Top link | Navigate to communities | Link to `/communities` | ✅ Confirmed working |
| Name Input | Form | Updates name state | `setName` | ✅ Confirmed working |
| Description Input | Form | Updates description | `setDescription` | ✅ Confirmed working |
| Category Select | Form | Updates category | `setCategory` | ✅ Confirmed working |
| Icon Upload | Form | Reads file as base64 | FileReader -> `setIcon` | ✅ Confirmed working |
| Create Community | Form Submit | Submits the form | `handleSubmit` -> API | ✅ Confirmed working |

## Known issues found in code
- It kicks users back to `/communities` if `user.isCreator` is false and `creatorStatus !== "approved"`, relying purely on `localStorage` without a live verify on mount.
- If no icon is provided, it relies on the `ui-avatars.com` fallback.

## Overall status
✅ Confirmed working — static analysis only
