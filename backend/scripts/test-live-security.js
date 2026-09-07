const axios = require('axios');
const API_BASE = 'https://arena-x-pn24.onrender.com/api';

async function testSecurity() {
    console.log('--- ARENA-X LIVE SECURITY TEST ---');

    // 1. Test NoSQL Injection on Login
    console.log('\n[1] Testing NoSQL Injection... Payload: { identifier: { "$ne": null }, password: { "$ne": null } }');
    try {
        const res = await axios.post(`${API_BASE}/auth/login`, {
            identifier: { "$ne": null },
            password: { "$ne": null }
        }, { validateStatus: () => true });

        console.log(`HTTP ${res.status}`);
        console.log(`Response: ${JSON.stringify(res.data)}`);
    } catch (e) {
        console.log(`Error: ${e.message}`);
    }

    let adminToken, ownerToken;
    try {
        const adminLogin = await axios.post(`${API_BASE}/auth/login`, { identifier: 'arenax_admin', password: 'ynrhMZ4EZp_JRis4' }, { validateStatus: () => true });
        adminToken = adminLogin.data.token;

        const ownerLogin = await axios.post(`${API_BASE}/auth/login`, { identifier: 'arenax_owner', password: '4MDduBcE83bENssH' }, { validateStatus: () => true });
        ownerToken = ownerLogin.data.token;
    } catch (e) {
        console.log('Could not login internal accounts... ', e.message);
    }

    if (adminToken && ownerToken) {
        const ownerDecode = JSON.parse(Buffer.from(ownerToken.split('.')[1], 'base64').toString());
        const ownerId = ownerDecode.id;

        console.log('\n[2] Testing Admin hitting Owner Role route...');
        const adminReq = await axios.patch(`${API_BASE}/admin/users/${ownerId}/role`, { role: 'user' }, {
            headers: { Authorization: `Bearer ${adminToken}` },
            validateStatus: () => true
        });
        console.log(`HTTP ${adminReq.status} -> ${JSON.stringify(adminReq.data)}`);

        console.log('\n[3] Testing Owner Self-Demotion...');
        const ownerReq = await axios.patch(`${API_BASE}/admin/users/${ownerId}/role`, { role: 'user' }, {
            headers: { Authorization: `Bearer ${ownerToken}` },
            validateStatus: () => true
        });
        console.log(`HTTP ${ownerReq.status} -> ${JSON.stringify(ownerReq.data)}`);
    } else {
        console.log('Tokens not available, skipping admin/owner API tests.');
    }
}

testSecurity();
