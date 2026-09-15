const axios = require('axios');
axios.post('https://arena-x-backend.onrender.com/api/auth/login', { username: 'arenax_owner', password: '1ba30643a607' })
    .then(r => console.log("SUCCESS_RENDER:", r.data.success, "USER:", r.data.user.role))
    .catch(e => console.log("ERROR_RENDER:", e.response?.data || e.message));
