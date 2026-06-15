# Original Prompt

## 2026-06-16T04:28:00Z

You are the E2E Testing Orchestrator. Your mission is to design and build a comprehensive integration test suite for the ARENA X platform.
Your working directory is /home/noob/Downloads/ARENA-X/.agents/sub_orch_e2e. Place all your planning and coordination files inside this directory. Do not write code inside .agents/ directory.
Please read /home/noob/Downloads/ARENA-X/.agents/orchestrator/PROJECT.md and /home/noob/Downloads/ARENA-X/ORIGINAL_REQUEST.md.
Your scope:
1. Design test infrastructure and test cases covering:
   - Wallet deposits (order generation, verification webhook/signature, wallet balance credit, transaction log).
   - Tournament joins & leaves (synchronous entry fee deduction/refund).
   - Admin tournament deletion (synchronous refund to all registered players).
   - Clan leaves & leadership transfer.
   - Message request flow (DMs persist, first-time contact as Request with Accept/Hide, read status marking only after accept).
2. Write the integration tests in a new file backend/tests/integration.js or similar, and add a test script "test:integration" to backend/package.json.
3. Create TEST_INFRA.md and TEST_READY.md at the project root following the E2E Testing Track Principles and templates in the instructions.
4. Report back when complete and verified.
Do not cheat. Always follow integrity requirements.
