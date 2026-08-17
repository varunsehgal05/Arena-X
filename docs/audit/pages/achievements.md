# Page: AchievementsPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/achievements`
**Auth required:** none explicit on page, but calls `/auth/me` to get profile data.
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\achievements\page.tsx`

## Purpose
Displays a list of achievements available on the platform and highlights the ones the current user has unlocked.

## Data & APIs used
- `GET /api/auth/me` (via `api.auth.getProfile()`) — fetched using `useLiveData` to retrieve the current user's unlocked achievements. Polling interval 60s.

## State management
- No local state (except what's inside `useLiveData`). 
- Derives `achievementsWithStatus` and `earned` lists from `user.achievements`.

## Key components
- `<AppLayout />` — Wrapper layout.
- `motion.div` — Animation.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| None (just display) | | | | |

## Known issues found in code
- Hardcoded mock data for the list of available achievements (`ACHIEVEMENTS` array).
- Rarity colors are hardcoded.

## Overall status
✅ Confirmed working (Static analysis only)
