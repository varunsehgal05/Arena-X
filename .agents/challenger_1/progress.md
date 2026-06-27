# Progress

Last visited: 2026-06-16T00:15:40Z

## Status
- **Investigation**: Complete. Inspected routes/users.js, routes/admin.js, and tests/integration.js.
- **Adversarial Test Script**: Written and executed at `backend/tests/stress.js`.
- **Integration Tests**: Executed successfully.
- **Handoff Report**: To be created next.

## Findings
1. Found a bug in the wallet deposit endpoint: depositing `"Infinity"` bypasses `isNaN` and positive validations, setting the balance in memory to `Infinity`. When serialized to JSON, `Infinity` becomes `null`, which causes the balance to be reset to `0` on database reload.
2. Verified that deleting a tournament with a multi-player team refunds only the leader (first player in the team array) exactly once, and does not leak or duplicate refunds to other players.
