# Page: Create Tournament
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/tournaments/create`
**Auth required:** logged-in
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\tournaments\create\page.tsx`

## Purpose
Provides a form for users to configure and submit a new tournament request to the admin for approval. Allows selecting games, modes, maps, entry fees, and scheduling.

## Data & APIs used
- `POST /tournaments` — Submits the new tournament payload when the form is fully validated.

## State management
- Uses `useState` for standard form fields: `title`, `mode`, `map`, `entryFee`, `prizePool`, `maxTeams`, `startsAt`, `rules`, `tags`, `region`.
- Local UI states: `selectedGame`, `error`, `submitted`, `datePickerOpen`, `tempStartsAt`.

## Key components
- `<AppLayout />` — Standard layout wrapper.
- Custom Date Picker Modal — Used for scheduling the tournament without relying on native ugly inputs across browsers.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Game Buttons | Form Top | Select Game | `handleGameChange` (Updates game, clears maps/modes) | ✅ Verified |
| Mode Checkboxes | Form Middle | Toggle Modes | `toggleMode` | ✅ Verified |
| Map Checkboxes | Form Middle | Toggle Maps | `toggleMap` | ✅ Verified |
| Start Date Input | Form Middle | Opens Date Picker | Sets `datePickerOpen` | ✅ Verified |
| Date Picker Done | Custom Modal | Confirm Date | Sets `form.startsAt` | ✅ Verified |
| Request Hosting | Form Bottom | Submit Form | `handleSubmit` -> API create -> Sets `submitted` | ✅ Verified |

## Known issues found in code
- The `GAME_CONFIG` is hardcoded in the component instead of being fetched from a global configuration or backend.
- "Prize pool must be strictly more than ₹500" logic is fully hardcoded in the frontend.
- When `handleSubmit` succeeds, it just sets `submitted = true` to show a success screen. No actual redirect happens automatically.
- Error handling in form validation is comprehensive but manually implemented (lots of `if (!form.field) return setError()`).

## Overall status
✅ Confirmed working (Static analysis)
