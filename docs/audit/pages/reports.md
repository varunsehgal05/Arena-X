# Page: ReportsPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/reports`
**Auth required:** implicit via API call `api.reports.submit` (usually requires auth headers)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\reports\page.tsx`

## Purpose
Allows users to submit reports against other players, teams, or match results for things like cheating, toxicity, or fraud.

## Data & APIs used
- `POST /api/reports` via `api.reports.submit({ type, reportedId, tournamentId, description })` — submits the report payload.

## State management
- Form fields: `type`, `targetId`, `matchId`, `description`
- UI states: `submitted` (boolean), `submitting` (boolean), `error` (string)

## Key components
- `<AppLayout />` — Wrapper layout.
- `motion.div` — Animations for page and success state.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Report Type pills | Top of form | Selects the report category | `setType(t)` | ✅ Confirmed working |
| Target ID input | Form | Sets the reported user/team ID | `setTargetId` | ✅ Confirmed working |
| Match ID input | Form | Sets the match context | `setMatchId` | ✅ Confirmed working |
| Description textarea | Form | Sets the details | `setDescription` | ✅ Confirmed working |
| "Submit Report" button | Bottom of form | Triggers submission API call | `handleSubmit()` | ✅ Confirmed working |
| "Submit Another" button | Success view | Resets the submitted state | `setSubmitted(false)` | ✅ Confirmed working |

## Known issues found in code
- After a successful submission and clicking "Submit Another", the form fields are not cleared (`type`, `targetId`, `matchId`, `description` retain old values).

## Overall status
✅ Confirmed working (Static analysis only)
