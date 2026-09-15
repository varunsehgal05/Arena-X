const axios = require('axios');
axios.post('https://arena-x-pn24.onrender.com/api/auth/login', { identifier: 'arenax_owner', password: '1ba30643a607' })
    .then(res => console.log('✅ LOGIN SUCCEEDED ON arena-x-pn24: ', res.data.success))
    .catch(err => console.log('❌ LOGIN FAILED ON arena-x-pn24: ', err.response?.data?.message || err.message));
