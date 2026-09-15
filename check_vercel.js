const axios = require('axios');
axios.get('https://arena-x-frontend.vercel.app/auth').then(res => {
    if (res.data.includes('REGISTER (PAUSED)')) {
        console.log('✅ Found "REGISTER (PAUSED)" on Vercel.');
    } else {
        console.log('❌ "REGISTER (PAUSED)" NOT found on Vercel!');
    }
    if (res.data.includes('SIGN IN WITH GOOGLE (PAUSED)')) {
        console.log('✅ Found "Google (PAUSED)" on Vercel.');
    } else {
        console.log('❌ "Google (PAUSED)" NOT found on Vercel!');
    }
}).catch(console.error);
