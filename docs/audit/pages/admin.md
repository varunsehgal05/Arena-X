# Page: Admin Dashboard
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/admin`
**Auth required:** Yes - Admin only (Client-side redirect if `user.role !== "admin"`)

## 1. Overview
A comprehensive administrative control panel for Arena-X. It provides tabs for Overview (Platform stats), Moderation (Reports & Clan Approvals), Tournaments & Payments, Users & Violations (Banning, Strikes, Audit logs), and Content Moderation (Community Posts and Clips).

## 2. Interactive Elements & Actions
### Moderation Tab
- **Resolve User Reports**: Buttons to "Ban User", "Issue Warning", or "Dismiss" call `api.admin.resolveReport(id, action)`.
- **Verify/Reject Clans**: Buttons to "Verify" or "Reject" call `api.admin.verifyClan(id, action)`.
- **Delete Clan**: Calls `api.admin.deleteClan(id)`.

### Tournaments & Payments Tab
- **Approve/Reject Tournaments**: Calls `api.admin.actionTournament(id, action)`.
- **Delete Tournament**: Calls `api.admin.deleteTournament(id)`.
- **Approve/Reject Creator Applications**: Calls `api.users.approveCreator(id)` or `rejectCreator(id)`.
- **Approve/Reject Payments**: Modals to verify withdrawal requests, calling `api.admin.approvePayment(id)` or `rejectPayment(id, note)`.
- **Direct Send Money**: Allows admin to add funds directly to any user's wallet via `api.admin.sendMoney(userId, amt, desc)`.

### Users & Violations Tab
- **User Search**: Calls `api.search.query(query, "user")` to find users.
- **Ban/Unban User**: Toggles ban status via `api.admin.banPlayer(userId, status, reason)`.
- **Clear Strikes**: Clears warnings for a specific user via `api.admin.clearUserStrikes(userId)`.
- **Revoke Sessions**: Logs out the user via `api.admin.revokeSessions(userId)`.
- **Delete Account**: Permanently deletes a user via `api.admin.deletePlayer(userId)`.
- **Clear All Platform Strikes**: Global reset button via `api.admin.clearAllStrikes()`.

### Content Tab
- **Delete Community Post**: Calls `api.admin.deleteCommunityPost(postId)`.
- **Delete Clip**: Calls `api.clips.delete(clipId)`.

## 3. Data Fetching
- Heavily uses `useLiveData` hooks with 10-second polling to fetch:
  - `api.admin.getStats()`
  - `api.admin.getReports()`
  - `api.admin.getPendingClans()`
  - `api.tournaments.getAll()` & `getPendingTournaments()`
  - `api.clans.getAll()`
  - `api.admin.getPayments()`
  - `api.users.getAppliedCreators()`
  - `api.admin.getViolations()`
  - `api.admin.getUsers()`
  - `api.admin.getCommunityPosts()`
  - `api.clips.getAll()`
  - `api.admin.getAuditLogs()`

## 4. Notable Findings / Issues
- ⚠️ **Client-side Authorization Check**: The page checks `if (!user || user.role !== "admin") { router.push("/"); }`. This means the JS bundle is loaded and briefly evaluated before redirecting. True protection relies on the backend `api.admin.*` endpoints enforcing authorization.
- ⚠️ **Polling Overhead**: There are 12 separate API endpoints being polled every 10 seconds via `useLiveData`. This will generate massive network traffic on the admin client and high load on the backend. A consolidated `getAdminDashboardData()` endpoint or WebSocket approach would be vastly more efficient.
- ✅ **Audit Logging**: Excellent visibility. The page pulls `api.admin.getAuditLogs()` to show a chronological history of every administrative action taken on the platform.
- ✅ **Rich Controls**: Gives administrators total control (banning, payment resolution, content deletion, direct wallet funding).
