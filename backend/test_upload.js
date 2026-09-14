const axios = require('axios');

async function run() {
    try {
        // 1. Login
        const loginRes = await axios.post('https://arena-x-pn24.onrender.com/api/auth/login', {
            email: 'arenax_admin',
            password: 'BIhSboIM_sqKppQB'
        });
        const token = loginRes.data.token;
        console.log("Logged in successfully. Token acquired.");

        // 2. Synthesize small 1x1 base64 string
        const base64 = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

        // 3. Send PATCH
        const patchRes = await axios.patch('https://arena-x-pn24.onrender.com/api/users/me', {
            avatar: base64
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("UPLOAD SUCCESS:", patchRes.data);
    } catch (err) {
        if (err.response) {
            console.error("UPLOAD CRASH:", err.response.status, err.response.data);
        } else {
            console.error("UPLOAD CRASH NATIVE:", err.message);
        }
    }
}
run();



