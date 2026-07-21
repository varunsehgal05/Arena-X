const BASE_URL = 'https://arena-x-pn24.onrender.com/api';

async function test() {
  console.log('=== STARTING ADMIN & BAN LOGIN/REGISTER RESTRICTIONS E2E TEST ===');

  // 1. Admin Login
  console.log('\n[1] Logging in as Admin (varun@arenax.gg)...');
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'varun@arenax.gg', password: 'password123' })
  });
  const adminData = await adminLoginRes.json();
  if (!adminLoginRes.ok || !adminData.token) {
    console.error('❌ Admin login failed:', adminData);
    process.exit(1);
  }
  const adminToken = adminData.token;
  console.log('✅ Admin logged in successfully. Token received.');

  // 2. Fetch User list to find toxic_codm's userId
  console.log('\n[2] Fetching user list to locate toxic_codm...');
  const usersRes = await fetch(`${BASE_URL}/admin/users`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const usersJson = await usersRes.json();
  const users = Array.isArray(usersJson) ? usersJson : (usersJson.data || []);
  if (!usersRes.ok || !Array.isArray(users)) {
    console.error('❌ Failed to fetch users:', usersJson);
    process.exit(1);
  }
  const toxicUser = users.find(u => u.username === 'toxic_codm');
  if (!toxicUser) {
    console.error('❌ toxic_codm not found in users list!');
    process.exit(1);
  }
  const userId = toxicUser._id || toxicUser.id;
  console.log(`` + '✅ Located toxic_codm. User ID: ' + userId + ', Banned status: ' + toxicUser.banned);

  // 3. Ban toxic_codm
  console.log('\n[3] Banning user toxic_codm...');
  const banRes = await fetch(`${BASE_URL}/admin/users/${userId}/ban`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ banned: true, reason: 'E2E Validation Test Ban' })
  });
  const banData = await banRes.json();
  if (!banRes.ok) {
    console.error('❌ Failed to ban user:', banData);
    process.exit(1);
  }
  console.log('✅ User toxic_codm banned successfully.');

  // 4. Test Login as banned user (should fail 403)
  console.log('\n[4] Attempting to login as banned user (toxic@arenax.gg)...');
  const toxicLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'toxic@arenax.gg', password: 'password123' })
  });
  const toxicLoginData = await toxicLoginRes.json();
  console.log(`Response Status: ${toxicLoginRes.status}`);
  console.log(`Response Body:`, toxicLoginData);
  if (toxicLoginRes.status === 403 && toxicLoginData.message === 'Account banned') {
    console.log('✅ Banned user login successfully BLOCKED with 403 Account banned.');
  } else {
    console.error('❌ Banned user login was NOT properly blocked with 403!');
  }

  // 5. Test Register with the same email (should fail 400 User already exists)
  console.log('\n[5] Attempting to request registration OTP with the banned user\'s email (toxic@arenax.gg)...');
  const regRes = await fetch(`${BASE_URL}/auth/register/send-phone-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'temp_toxic_username',
      email: 'toxic@arenax.gg',
      phone: '+919999999999'
    })
  });
  const regData = await regRes.json();
  console.log(`Response Status: ${regRes.status}`);
  console.log(`Response Body:`, regData);
  if (regRes.status === 400 && regData.message === 'User already exists') {
    console.log('✅ Duplicate email registration successfully BLOCKED with 400 User already exists.');
  } else {
    console.error('❌ Duplicate registration was NOT blocked with 400 User already exists!');
  }

  // 6. Revoke active sessions for toxic_codm
  console.log('\n[6] Revoking active sessions for toxic_codm...');
  const revokeRes = await fetch(`${BASE_URL}/admin/users/${userId}/revoke-sessions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const revokeData = await revokeRes.json();
  if (revokeRes.ok) {
    console.log('✅ Sessions revoked successfully.');
  } else {
    console.error('❌ Session revocation failed:', revokeData);
  }

  // 7. Unban toxic_codm (Restore state)
  console.log('\n[7] Unbanning user toxic_codm to restore database state...');
  const unbanRes = await fetch(`${BASE_URL}/admin/users/${userId}/ban`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ banned: false })
  });
  const unbanData = await unbanRes.json();
  if (!unbanRes.ok) {
    console.error('❌ Failed to unban user:', unbanData);
    process.exit(1);
  }
  console.log('✅ User toxic_codm unbanned successfully.');

  // 8. Fetch Admin Audit Logs and verify the actions are listed
  console.log('\n[8] Fetching admin audit logs to verify logging of these actions...');
  const logsRes = await fetch(`${BASE_URL}/admin/audit-logs`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const logsJson = await logsRes.json();
  const logs = Array.isArray(logsJson) ? logsJson : (logsJson.data || []);
  if (!logsRes.ok || !Array.isArray(logs)) {
    console.error('❌ Failed to fetch audit logs:', logsJson);
    process.exit(1);
  }
  
  const relevantLogs = logs.filter(log => log.targetId === userId);
  console.log(`Located ${relevantLogs.length} audit entries for target user ${userId}:`);
  relevantLogs.forEach(log => {
    console.log(`- Action: ${log.action}, Details: ${log.details}, Date: ${log.createdAt}`);
  });

  const hasBanLog = relevantLogs.some(log => log.action === 'BAN_USER' && log.details.includes('E2E Validation Test Ban'));
  const hasUnbanLog = relevantLogs.some(log => log.action === 'UNBAN_USER');
  const hasRevokeLog = relevantLogs.some(log => log.action === 'REVOKE_SESSIONS');

  if (hasBanLog && hasUnbanLog && hasRevokeLog) {
    console.log('\n🎉 ALL AUDIT LOGS VERIFIED SUCCESSFULLY (SEC-04 / TEST-05 Passed!)');
  } else {
    console.error('\n❌ Audit logs missing some records!', { hasBanLog, hasUnbanLog, hasRevokeLog });
  }

  console.log('\n=== E2E VALIDATION COMPLETE ===');
}

test().catch(err => {
  console.error('Test script crashed:', err);
});
