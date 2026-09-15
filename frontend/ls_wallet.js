const fs = require('fs');
try {
    console.log(fs.readdirSync('../components/wallet'));
} catch (e) {
    console.log('Error:', e.message);
}
