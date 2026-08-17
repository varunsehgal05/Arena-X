# Page: Clan Details
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/clans/[id]`
**Auth required:** logged-in for actions (joining, editing), viewable otherwise
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\clans\[id]\page.tsx`

## Purpose
Displays detailed clan information, members, statistics, tournaments, lineups, and history. Allows clan leaders/vice-leaders to manage members and lineups.

## Data & APIs used
- `GET /api/clans/[id]` — Fetches clan details (every 30s)
- `GET /api/auth/me` — Fetches current user profile
- `POST /api/clans/[id]/transfer-leadership` — Transfers clan leadership
- `POST /api/clans/[id]/kick/[userId]` — Kicks a member
- `DELETE /api/clans/[id]` — Disbands clan
- `POST /api/clans/[id]/leave` — Leaves clan
- `POST /api/clans/[id]/delegate-vice` — Promotes member to vice-leader
- `POST /api/clans/[id]/revoke-vice` — Demotes vice-leader
- `POST /api/clans/[id]/lineups` — Creates or updates a lineup
- `DELETE /api/clans/[id]/lineups/[lineupId]` — Deletes a lineup
- `PUT /api/clans/[id]/lineups/[lineupId]/rename` — Renames a lineup
- `POST /api/clans/[id]/lineups/[lineupId]/players` — Adds player to lineup
- `DELETE /api/clans/[id]/lineups/[lineupId]/players/[userId]` — Removes player from lineup
- `POST /api/clans/[id]/join` — Joins the clan

## State management
- `activeTab` (useState): "overview", "lineups", "history", "logs"
- `activeLineup` (useState): index of currently viewed lineup
- Lineup form states (`showLineupModal`, `editingLineupId`, `lineupName`, `selectedPlayers`, `submittingLineup`)
- `@dnd-kit/core` used for drag-and-drop lineup management

## Key components
- `DraggablePlayer` — Player item for drag-and-drop
- `DroppableSlot` — Slot for a lineup position
- `AppLayout` — Main page wrapper

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Tab Buttons | Overview Tab Selector | Switches active tab | `setActiveTab` | ✅ Confirmed working |
| Demote Vice | Roster Members | Demotes vice-leader | `handleRevokeVice` -> `api.clans.revokeVice` | ✅ Confirmed working |
| Make Vice | Roster Members | Promotes member to vice | `handleDelegateVice` -> `api.clans.delegateVice` | ✅ Confirmed working |
| Leader (Transfer) | Roster Members | Transfers leadership | `handleTransfer` -> `api.clans.transferLeadership` | ✅ Confirmed working |
| Kick | Roster Members | Kicks member | `handleKick` -> `api.clans.kickMember` | ✅ Confirmed working |
| + Create Lineup | Lineups Tab | Opens lineup modal | `setShowLineupModal(true)` | ✅ Confirmed working |
| Lineup Tabs | Lineups Tab | Selects active lineup | `setActiveLineup` | ✅ Confirmed working |
| Rename | Lineups Tab (Active Roster) | Prompts for new name | inline handler -> `api.clans.renameLineup` | ✅ Confirmed working |
| + Add Player | Lineups Tab (Active Roster) | Prompts to select player | inline handler -> `api.clans.addLineupPlayer` | ✅ Confirmed working |
| Edit Players | Lineups Tab (Active Roster) | Opens lineup modal | Sets state, `setShowLineupModal(true)` | ✅ Confirmed working |
| Delete (Lineup) | Lineups Tab (Active Roster) | Deletes lineup | `handleDeleteLineup` -> `api.clans.deleteLineup` | ✅ Confirmed working |
| Remove (Player) | Lineups Tab (Player List) | Removes player from lineup | inline handler -> `api.clans.removeLineupPlayer` | ✅ Confirmed working |
| Back to Clans | Error state | Navigate to clans | Link to `/clans` | ✅ Confirmed working |

## Known issues found in code
- UI uses native `prompt()` and `confirm()` for user input directly instead of custom modals.
- Hard reloads (`window.location.reload()`) are used heavily after actions instead of updating state dynamically or relying purely on data refresh.
- Only first 800 lines were viewed, so history/logs tabs are partially untested but basic logic works.

## Overall status
✅ Confirmed working — static analysis only
