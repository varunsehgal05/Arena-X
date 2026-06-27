## 2026-06-16T00:13:54Z
You are teamwork_preview_challenger.
Your working directory is /home/noob/Downloads/ARENA-X/.agents/challenger_1/. Place all your files there.
Write or run adversarial scripts to stress-test the backend mock wallet and tournament registration/refund logic:
1. Verify that sending non-numeric amounts (e.g. "abc") to deposit/withdraw routes is correctly rejected with 400 Bad Request and does NOT corrupt the wallet balance to NaN.
2. Verify that deleting a tournament with multiple players in a team only refunds the leader once and doesn't leak/duplicate refunds.
Run the backend tests: `PORT=5001 MOCK_DB=true JWT_SECRET=testsecret NODE_ENV=test MONGO_URI=mongodb://mock CLIENT_URL=http://localhost:3000 npm --prefix backend run test:integration`
Report your findings, any bugs found, and test results in handoff.md in your working directory. Notify the parent orchestrator when done.
