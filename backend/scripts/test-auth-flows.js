const fs = require('fs');

async function waitForHealth() {
    const start = Date.now();
    while (Date.now() - start < 10000) {
        try {
            const res = await fetch('http://localhost:5005/api/health');
            if (res.ok) return;
        } catch (_) { }
        await new Promise(r => setTimeout(r, 200));
    }
    throw new Error('Server did not become healthy');
}

async function test() {
    require('../server.js');
    await waitForHealth();
    const BASE = 'http://localhost:5005/api';
    console.log('Testing against ' + BASE);

    const suffix = Date.now();
    const regPayload = {
        name: 'Test Name',
        username: 'varun_auth_' + suffix,
        email: 'varun_auth_' + suffix + '@example.com',
        password: 'Password123!',
        phone: '+919900' + String(suffix).slice(-6)
    };

    // 1. Normal Register
    console.log('1. Testing Normal Register...');
    const regRes = await fetch(BASE + '/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regPayload)
    });
    const regJson = await regRes.json();
    console.log('Register HTTP Status:', regRes.status);
    console.log('Register Response:', regJson);
    if (regRes.status !== 201) throw new Error('Register Failed');

    // 2. Normal Login
    console.log('\n2. Testing Normal Login...');
    const loginRes = await fetch(BASE + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: regPayload.email, password: regPayload.password })
    });
    const loginJson = await loginRes.json();
    console.log('Login HTTP Status:', loginRes.status);
    console.log('Login Response:', loginJson);
    if (loginRes.status !== 200) throw new Error('Login Failed');

    // 3. Google Login / Register Endpoint check
    console.log('\n3. Testing Google Register...');
    const googleRes1 = await fetch(BASE + '/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `google_${suffix}@example.com`, name: 'Google User' })
    });
    const googleJson1 = await googleRes1.json();
    console.log('Google Reg Status:', googleRes1.status);
    console.log('Google Reg Response:', googleJson1);
    if (googleRes1.status !== 200) throw new Error('Google Reg Failed');

    console.log('\n4. Testing Google Login (Existing User)...');
    const googleRes2 = await fetch(BASE + '/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `google_${suffix}@example.com`, name: 'Google User' })
    });
    const googleJson2 = await googleRes2.json();
    console.log('Google Login Status:', googleRes2.status);
    console.log('Google Login Response:', googleJson2);
    if (googleRes2.status !== 200) throw new Error('Google Login Failed');

    console.log('\nAll 4 Auth Flows Tested Successfully!');
}
test().catch(err => {
    console.error(err);
    process.exit(1);
});
