const fs = require('fs');
fetch('https://arena-x-pn24.onrender.com/api/auth/magic-reset')
    .then(res => res.json())
    .then(data => fs.writeFileSync('json.json', JSON.stringify(data, null, 2)))
    .catch(console.error);
