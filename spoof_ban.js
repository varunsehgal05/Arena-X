const axios = require('axios');
const jwt = require('jsonwebtoken'); // Assuming backend uses jsonwebtoken
require('dotenv').config({ path: './backend/.env' });

async function testBan() {
    try {
        // Generate a spoofed Owner token
        const token = jwt.sign({ id: '6aa89c3f5e3e2c001f3e790d', role: 'owner' }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // We need a target user id. Let's just create a dummy ID, Mongoose might say 'User not found' which is fine (means route executed).
        const targetUserId = '609c12345678901234567890';

        const res = await axios.post(`http://127.0.0.1:5000/api/admin/users/${targetUserId}/ban`, {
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
