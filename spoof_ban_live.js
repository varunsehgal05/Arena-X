const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: './backend/.env' });

async function testBan() {
    try {
        const token = jwt.sign({ id: '64d4a8e3230b42fbbca660d1', role: 'owner' }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // We get a real user ID by asking the API first or just using a fake one to see if it responds with "User not found" (404) or a 500 error!
        const targetUserId = '64d4abcd1234567890abcdef'; // Random dummy ID that matches Mongo object ID format

        console.log('Hitting production: https://arena-x-pn24.onrender.com/api/admin/users/' + targetUserId + '/ban');

        const res = await axios.post(`https://arena-x-pn24.onrender.com/api/admin/users/${targetUserId}/ban`, {
            banned: true,
            reason: 'Testing the ban route'
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('SUCCESS:', res.data);
    } catch (err) {
        if (err.response) {
            console.log('ERROR STATUS:', err.response.status);
            console.log('ERROR DATA:', err.response.data);
        } else {
            console.log('ERROR:', err.message);
        }
    }
}
testBan();
