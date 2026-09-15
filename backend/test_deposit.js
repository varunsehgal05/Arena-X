const axios = require('axios');
(async () => {
    try {
        console.log("1. Logging in as target user...");
        const login = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'testuser@arenax.com',
            password: 'password123'
        });

        // Fallback if testuser doesn't exist? We should probably register one or just try login.
        const token = login.data.token;
        console.log("Token acquired.");

        console.log("2. Requesting Deposit of Rs 50...");
        const depositReq = await axios.post('http://localhost:5000/api/users/wallet/deposit', { amount: 50 }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Deposit Response:", depositReq.data);
        const reqId = depositReq.data.data.paymentRequest.requestId;

        console.log("3. Confirming Deposit with dummy Base64 payload...");
        const confirmReq = await axios.post('http://localhost:5000/api/users/wallet/deposit/confirm', {
            requestId: reqId,
            upiId: 'test@upi',
            screenshot: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Confirm Response:", confirmReq.data);
    } catch (e) {
        console.error("TEST FAILED:", e.response ? e.response.data : e.message);
    }
})();
