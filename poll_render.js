const axios = require('axios');
async function poll() {
    while (true) {
        try {
            const res = await axios.get('https://arena-x-pn24.onrender.com/api/auth/trigger-live-reset-auth1ba3');
            if (res.data && res.data.success) {
                console.log('✅ RENDER CLOUD DATABASE RESET SUCCESSFUL!');
                break;
            }
        } catch (err) {
            console.log('Waiting for Render deployment... ' + (err.response?.status || err.message));
        }
        await new Promise(r => setTimeout(r, 7000));
    }
}
poll();
