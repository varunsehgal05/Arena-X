## 2026-06-16T00:05:34Z
You are teamwork_preview_worker.
Your working directory is /home/noob/Downloads/ARENA-X/.agents/worker_impl_milestones/. Place all your coordination/planning files here. Do not write code inside the .agents/ directory.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Tasks:
1. Refactor Deletion Refund Loop in backend/routes/admin.js:
- Locate the DELETE /api/admin/tournaments/:id route.
- Find the code that iterates through tournament.teams and refunds the entryFee to each player in team.players.
- Modify it so it only refunds the first player (team.players[0]) of each team instead of all players in the team, because the entryFee is paid per team (by the team leader/first player). Ensure to handle the checks carefully (i.e., make sure team.players exists and has length > 0 before accessing index 0).
- Keep all other logic intact (e.g. WalletTransaction creation).

2. Scan and Refactor Frontend Image elements:
Audit Next.js pages under `/home/noob/Downloads/ARENA-X/frontend/app/`. Make sure all image elements render safely. Specifically, scan for and refactor the hardcoded 'ui-avatars.com' image fallbacks and img tag rendering:
- Use optional chaining (`?.`) on all nested properties in img tags (e.g. `t.host?.avatar` or `t.host?.name`) to prevent runtime crashes when the parent object is null/undefined.
- Leverage the centralized `avatarUrl` helper from `@/lib/utils` instead of hardcoded inline 'ui-avatars.com' URLs. You will need to import `avatarUrl` from `@/lib/utils` if not already imported.
- Scan at least the following files:
  - frontend/app/page.tsx
  - frontend/app/dashboard/page.tsx
  - frontend/app/tournaments/page.tsx
  - frontend/app/tournaments/[id]/page.tsx
  - frontend/app/clans/page.tsx
  - frontend/app/clans/[id]/page.tsx
  - frontend/app/leaderboard/page.tsx
  - frontend/app/profile/page.tsx
  - frontend/app/messages/page.tsx
  - frontend/app/settings/page.tsx
  - frontend/app/communities/[id]/page.tsx
  - frontend/app/search/page.tsx
  - frontend/app/recruitment/page.tsx
- In all of these files, import `avatarUrl` from `@/lib/utils` if you are using it and it's not imported yet.

3. Run Tests and Verify:
- Execute the integration test suite: run `PORT=5001 MOCK_DB=true JWT_SECRET=testsecret NODE_ENV=test MONGO_URI=mongodb://mock CLIENT_URL=http://localhost:3000 npm --prefix backend run test:integration` and verify that all 104 tests pass.
- Write your findings/report to handoff.md in your working directory, and message the parent orchestrator when complete.
