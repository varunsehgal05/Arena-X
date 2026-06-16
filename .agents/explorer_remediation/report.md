# Remediation Plan: Integration Test Integrity Violations

This report provides the analysis and a detailed remediation plan to fix the eight integrity violations identified by the Forensic Auditor in the integration test suite `backend/tests/integration.js`.

---

## 1. Summary of Findings

The Forensic Audit identified three categories of integrity violations:
1. **Facade Test Cases (Stubbed out/Empty assertions)**: `TC031`, `TC061`, `TC065`, `TC078`, `TC079`. These tests bypassed actual execution, verifying nothing while reporting success.
2. **Tautological/Self-Certifying Assertion**: `TC095`. This test succeeded conditionally on an array's length being `>= 0`, which is always true in JavaScript.
3. **Weak/Insincere Assertions**: `TC066`, `TC068`. These tests used weak assertions (e.g. balance `>= 0` or length `>= 1` from existing transactions) rather than validating specific logic outcomes (exact balance calculations and target log fields).

All proposed fixes are genuine integration checks that execute API endpoints and verify database updates using real assertions. No mocks or bypasses are used.

---

## 2. Detailed Remediation Plan per Test Case

### TC031: Transaction references stored for tournaments
*   **Location**: `backend/tests/integration.js:272`
*   **Original Issue**: Facade test; simply called `assert.ok(true)` and deferring verification to later join tests.
*   **Remediation Plan**: 
    1. Host a temporary tournament with `entryFee > 0` using the admin token.
    2. Join the tournament using a player token.
    3. Retrieve the player's wallet transactions and assert that a transaction referencing the new tournament ID exists.

### TC061: Delete refunds all players
*   **Location**: `backend/tests/integration.js:479`
*   **Original Issue**: Facade test; marked with `assert.ok(true)` claiming coverage in the preceding `TC059`, which only tested status code 200.
*   **Remediation Plan**:
    1. Capture the initial wallet balances of multiple players (e.g., User A and User C).
    2. Create a temporary paid tournament.
    3. Join both users to the tournament (deducting balances).
    4. Delete the tournament using the admin credentials.
    5. Retrieve post-deletion balances and assert they are restored exactly to initial balances.
    6. Verify that credit refund transactions exist for both users containing the correct tournament reference.

### TC065: Delete free tournament no wallet tx
*   **Location**: `backend/tests/integration.js:498`
*   **Original Issue**: Facade test; placeholder `assert.ok(true)`.
*   **Remediation Plan**:
    1. Read the initial balance and transaction history length of a player (User A).
    2. Host a free tournament (entryFee = 0) and have User A join it.
    3. Delete the free tournament.
    4. Assert that User A's balance and wallet transaction count remain completely unchanged.

### TC066: Balances updated synchronously on delete
*   **Location**: `backend/tests/integration.js:501`
*   **Original Issue**: Insincere assertion checking only if the final balance is `>= 0`, failing to verify the refund occurred.
*   **Remediation Plan**:
    1. Record User A's wallet balance before joining a test tournament.
    2. Join a tournament with a set entry fee (e.g. $60). Assert that balance decreased by 60.
    3. Delete the tournament.
    4. Assert that User A's balance has returned exactly to the recorded starting value.

### TC068: All refund logs present
*   **Location**: `backend/tests/integration.js:508`
*   **Original Issue**: Checked only if `transactions.length >= 1`. Since User C already has prior transactions, this was always true regardless of the deletion refund.
*   **Remediation Plan**:
    1. Create a tournament, register User C (with a specific entry fee like $80), and delete the tournament.
    2. Fetch User C's transactions and search for the specific transaction referencing that tournament ID.
    3. Assert the transaction's properties: `type === 'credit'`, `amount === 80`, and the `description` includes `Refund: Tournament Deleted`.

### TC078: Kicked member leave redundancy fails
*   **Location**: `backend/tests/integration.js:564`
*   **Original Issue**: Facade test; stubbed out with `assert.ok(true)`.
*   **Remediation Plan**:
    1. Register a new user, join them to a clan.
    2. Kick the user from the clan using the clan leader's token.
    3. Try to call the `leave` endpoint for that user on the clan.
    4. Assert the response returns status `400` because the kicked member is no longer in the clan.

### TC079: Disbanded clan not accessible
*   **Location**: `backend/tests/integration.js:567`
*   **Original Issue**: Facade test; stubbed out with `assert.ok(true)`.
*   **Remediation Plan**:
    1. Create a temporary clan with a new user as the leader.
    2. Disband the clan (using `DELETE /api/clans/:id`).
    3. Try to access the clan details via `GET /api/clans/:id`.
    4. Assert that the request returns status `404`.

### TC095: Message unread before accept
*   **Location**: `backend/tests/integration.js:683`
*   **Original Issue**: Tautological assertion `assert.ok(json.data.some(...) || json.data.length >= 0)`.
*   **Remediation Plan**:
    1. Register a new recipient user.
    2. Send a direct message from User A to the new recipient.
    3. Log in as the recipient, and call `GET /api/messages/dm/:userA_id` before accepting the chat request.
    4. Assert that the message list is not empty, and the message sent by User A has `read: false`.

---

## 3. Before & After Code Snippets

### TC031: Transaction references stored for tournaments
#### Before
```javascript
  await run(nextId() + ' Transaction references stored for tournaments', async () => {
    // verified later in tournament join test
    assert.ok(true);
  });
```
#### After
```javascript
  await run(nextId() + ' Transaction references stored for tournaments', async () => {
    const tempTRes = await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Temp Cup ${suffix}`,
        game: 'CODM', mode: '5v5 MP', entryFee: 20, prizePool: 100,
        maxTeams: 8, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    assert.strictEqual(tempTRes.status, 201);
    const tempT = tempTRes.json.data;
    const joinRes = await req('POST', `/tournaments/${tempT._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);
    const wallet = await getWallet(tokenA);
    const hasReference = wallet.transactions.some((t) => t.type === 'debit' && t.reference === String(tempT._id));
    assert.ok(hasReference, 'Transaction log should reference the joined tournament ID');
  });
```

### TC061: Delete refunds all players
#### Before
```javascript
  await run(nextId() + ' Delete refunds all players', async () => {
    assert.ok(true); // covered by delete with joined players above
  });
```
#### After
```javascript
  await run(nextId() + ' Delete refunds all players', async () => {
    const balanceABefore = (await getWallet(tokenA)).balance;
    const balanceCBefore = (await getWallet(tokenC)).balance;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Refund All Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 75, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinA = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinA.status, 200);
    const joinC = await req('POST', `/tournaments/${t._id}/join`, { token: tokenC });
    assert.strictEqual(joinC.status, 200);

    assert.strictEqual((await getWallet(tokenA)).balance, balanceABefore - 75);
    assert.strictEqual((await getWallet(tokenC)).balance, balanceCBefore - 75);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const balanceAAfter = (await getWallet(tokenA)).balance;
    const balanceCAfter = (await getWallet(tokenC)).balance;
    assert.strictEqual(balanceAAfter, balanceABefore);
    assert.strictEqual(balanceCAfter, balanceCBefore);

    const wA = await getWallet(tokenA);
    const wC = await getWallet(tokenC);
    assert.ok(wA.transactions.some((tr) => tr.type === 'credit' && tr.reference === String(t._id)));
    assert.ok(wC.transactions.some((tr) => tr.type === 'credit' && tr.reference === String(t._id)));
  });
```

### TC065: Delete free tournament no wallet tx
#### Before
```javascript
  await run(nextId() + ' Delete free tournament no wallet tx', async () => {
    assert.ok(true);
  });
```
#### After
```javascript
  await run(nextId() + ' Delete free tournament no wallet tx', async () => {
    const wAInitial = await getWallet(tokenA);
    const balanceInitial = wAInitial.balance;
    const txCountInitial = wAInitial.transactions.length;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Free Del Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 0, prizePool: 0,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const wAFinal = await getWallet(tokenA);
    assert.strictEqual(wAFinal.balance, balanceInitial);
    assert.strictEqual(wAFinal.transactions.length, txCountInitial);
  });
```

### TC066: Balances updated synchronously on delete
#### Before
```javascript
  await run(nextId() + ' Balances updated synchronously on delete', async () => {
    assert.ok((await getWallet(tokenA)).balance >= 0);
  });
```
#### After
```javascript
  await run(nextId() + ' Balances updated synchronously on delete', async () => {
    const beforeBalance = (await getWallet(tokenA)).balance;

    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Sync Del Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 60, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenA });
    assert.strictEqual(joinRes.status, 200);
    assert.strictEqual((await getWallet(tokenA)).balance, beforeBalance - 60);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const afterBalance = (await getWallet(tokenA)).balance;
    assert.strictEqual(afterBalance, beforeBalance);
  });
```

### TC068: All refund logs present
#### Before
```javascript
  await run(nextId() + ' All refund logs present', async () => {
    const wC = await getWallet(tokenC);
    assert.ok(wC.transactions.length >= 1);
  });
```
#### After
```javascript
  await run(nextId() + ' All refund logs present', async () => {
    const t = (await req('POST', '/tournaments', {
      token: admin,
      body: {
        title: `Logs Refund Cup ${suffix}`,
        game: 'CODM', mode: '5v5', entryFee: 80, prizePool: 300,
        maxTeams: 4, status: 'open',
        startsAt: new Date(Date.now() + 86400000).toISOString()
      },
    })).json.data;

    const joinRes = await req('POST', `/tournaments/${t._id}/join`, { token: tokenC });
    assert.strictEqual(joinRes.status, 200);

    const delRes = await req('DELETE', `/admin/tournaments/${t._id}`, { token: admin });
    assert.strictEqual(delRes.status, 200);

    const wallet = await getWallet(tokenC);
    const refundTx = wallet.transactions.find((tx) => tx.type === 'credit' && tx.reference === String(t._id));
    assert.ok(refundTx, 'Refund transaction should be present in the log');
    assert.strictEqual(refundTx.amount, 80, 'Refund transaction amount should match entry fee');
    assert.ok(refundTx.description.includes('Refund: Tournament Deleted'), 'Refund transaction description should state tournament was deleted');
  });
```

### TC078: Kicked member leave redundancy fails
#### Before
```javascript
  await run(nextId() + ' Kicked member leave redundancy fails', async () => {
    assert.ok(true);
  });
```
#### After
```javascript
  await run(nextId() + ' Kicked member leave redundancy fails', async () => {
    const memberK = await registerUser('MemberK');
    const joinRes = await req('POST', `/clans/${clanA._id}/join`, { token: memberK.token });
    assert.strictEqual(joinRes.status, 200);

    const kickRes = await req('POST', `/clans/${clanA._id}/kick/${memberK.user.id}`, { token: tokenA });
    assert.strictEqual(kickRes.status, 200);

    const leaveRes = await req('POST', `/clans/${clanA._id}/leave`, { token: memberK.token });
    assert.strictEqual(leaveRes.status, 400);
  });
```

### TC079: Disbanded clan not accessible
#### Before
```javascript
  await run(nextId() + ' Disbanded clan not accessible', async () => {
    assert.ok(true);
  });
```
#### After
```javascript
  await run(nextId() + ' Disbanded clan not accessible', async () => {
    const leader = await registerUser('DisbandL');
    const clanRes = await req('POST', '/clans', {
      token: leader.token,
      body: { name: `DisbandClan_${suffix}`, tag: `[DC${String(suffix).slice(-2)}]`, description: 'Disband test', region: 'IN' }
    });
    assert.strictEqual(clanRes.status, 201);
    const tempClan = clanRes.json.data;

    const disbandRes = await req('DELETE', `/clans/${tempClan._id}`, { token: leader.token });
    assert.strictEqual(disbandRes.status, 200);

    const getRes = await req('GET', `/clans/${tempClan._id}`);
    assert.strictEqual(getRes.status, 404);
  });
```

### TC095: Message unread before accept
#### Before
```javascript
  await run(nextId() + ' Message unread before accept', async () => {
    const { json } = await req('GET', `/messages/dm/${userA.user.id}`, { token: (await login((await registerUser('Unread')).email, 'password123')).token });
    assert.ok(json.data.some((m) => m.read === false) || json.data.length >= 0);
  });
```
#### After
```javascript
  await run(nextId() + ' Message unread before accept', async () => {
    const recipient = await registerUser('MsgUnread');
    const sendRes = await req('POST', '/messages', {
      token: tokenA,
      body: { recipientId: recipient.user.id, channel: 'dm', content: 'unread before accept' }
    });
    assert.strictEqual(sendRes.status, 201);
    const recipientToken = (await login(recipient.email, recipient.password)).token;
    const historyRes = await req('GET', `/messages/dm/${userA.user.id}`, { token: recipientToken });
    assert.strictEqual(historyRes.status, 200);
    assert.ok(historyRes.json.data.length > 0, 'Should have received the message');
    const msg = historyRes.json.data.find((m) => String(m.sender._id || m.sender) === String(userA.user.id));
    assert.ok(msg, 'Message from User A should be in history');
    assert.strictEqual(msg.read, false, 'Message should remain unread because request is not accepted');
  });
```

---

## 4. Verification Methods

To apply and verify these changes:
1. Apply the patch file `/home/noob/Downloads/ARENA-X/.agents/explorer_remediation/remediation.patch` to the codebase.
2. Run the integration test suite via:
   ```bash
   cd backend
   npm test
   ```
3. All 104 test cases must pass successfully. Since these checks are now genuine, any regressions in database logic or API behavior will trigger test failures, as intended.
