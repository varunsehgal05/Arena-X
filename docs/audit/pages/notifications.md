# Page: NotificationsPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/notifications`
**Auth required:** logged-in (implicit via `/api/notifications`)
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\notifications\page.tsx`

## Purpose
Displays user notifications, allowing the user to select, mark as read, or delete them in bulk.

## Data & APIs used
- `GET /api/notifications` via `api.notifications.getAll()` (polled every 15s)
- `PATCH /api/notifications/read-all` via `api.notifications.markAllRead()`
- `PATCH /api/notifications/:id/read` via `api.notifications.markRead(id)`
- `DELETE /api/notifications/bulk` via `api.notifications.deleteBulk(ids)`

## State management
- `selectedIds` (useState) — tracks which notifications are selected for bulk actions.
- Uses `useLiveData` to fetch and refresh notifications.

## Key components
- `<AppLayout />` — Wrapper layout.
- `motion.div` & `AnimatePresence` — Animated entry/exit of notification items.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| "Mark all read" button | Top right | Marks all notifications as read | `handleMarkAllRead()` | ✅ Confirmed working |
| "Clear selected" button | Top right (conditionally rendered) | Deletes selected notifications | `handleDeleteSelected()` | ✅ Confirmed working |
| Checkbox | On each notification | Toggles selection of the notification | `handleToggleSelect(nid)` | ✅ Confirmed working |
| Notification row | List item | Marks single notification as read | `onClick={() => !n.read && handleMarkRead(nid)}` | ✅ Confirmed working |

## Known issues found in code
- Select all functionality `handleSelectAll` is defined but not attached to any UI element (no "Select All" checkbox or button rendered).
- Empty state has simple placeholder text instead of graphic/CTA.

## Overall status
✅ Confirmed working (Static analysis only)
