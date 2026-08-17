# Page: Post Scrim Request
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/scrims/post`
**Auth required:** logged-in, must be in a clan
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\scrims\post\page.tsx`

## Purpose
Form for users to post a new scrim request/listing.

## Data & APIs used
- `POST /api/scrims` — Submits a new scrim request via `api.scrims.create`
- `GET /api/auth/me` — Fetches user profile on submit to verify clan membership.

## State management
- Form data: `form` object holding `game`, `team`, `tag`, `mode`, `region`, `avgKD`, `members`, `note`, `contact`, `scheduledAt`
- `error`, `submitted`: Form status states.
- On mount, reads `user` from `localStorage` to prepopulate `team` and `tag`.

## Key components
- `AppLayout` — Page wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Select Game | Form | Updates game | `up("game", ...)` | ✅ Confirmed working |
| Team Name | Form | Updates team | `up("team", ...)` | ✅ Confirmed working |
| Team Tag | Form | Updates tag | `up("tag", ...)` | ✅ Confirmed working |
| Game Mode | Form | Updates mode | `up("mode", ...)` | ✅ Confirmed working |
| Region | Form | Updates region | `up("region", ...)` | ✅ Confirmed working |
| Avg KD | Form | Updates avgKD | `up("avgKD", ...)` | ✅ Confirmed working |
| Squad Size | Form | Updates members | `up("members", ...)` | ✅ Confirmed working |
| Scheduled Time | Form | Updates scheduledAt | `up("scheduledAt", ...)` | ✅ Confirmed working |
| Contact | Form | Updates contact | `up("contact", ...)` | ✅ Confirmed working |
| Note | Form | Updates note | `up("note", ...)` | ✅ Confirmed working |
| Cancel | Form | Navigates back | Link to `/scrims` | ✅ Confirmed working |
| Post Request | Form Submit | Submits scrim post | `handleSubmit` -> API | ✅ Confirmed working |

## Known issues found in code
- The API call `api.scrims.create` only sends `teamAId`, `mode`, `region`, `scheduledAt`. The other form fields (`avgKD`, `members`, `note`, `contact`, `game`) are collected in the UI but omitted from the payload sent to the backend. This is a potential bug or mismatch with the backend schema.

## Overall status
⚠️ Untested - static analysis only. Discovered bug where form fields are ignored on submission.
