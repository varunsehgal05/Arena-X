const axios = require('axios');

async function testAll() {
    const credentials = [
        { username: 'arenax_owner', password: '1ba30643a607' },
        { username: 'arenax_admin', password: '2f6b359c63dd' },
        { username: 'arenax_subadmin', password: '425eb95b6b24' },
        { username: 'arenax_test', password: '8413e5fc6bc3' },
    ];
    const results = [];
    for (const cred of credentials) {
        try {
            const res = await axios.post('http://127.0.0.1:5000/api/auth/login', cred);
            results.push({ username: cred.username, success: res.data.success });
        } catch (err) {
            results.push({ username: cred.username, success: false, error: err.response?.data?.message || err.message });
        }
    }
    console.log('RESULTS_RAW:', JSON.stringify(results, null, 2));
}
testAll();
