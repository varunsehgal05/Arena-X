fetch('https://arena-x-pn24.onrender.com/api/auth/magic-reset')
    .then(res => res.json())
    .then(data => console.log(JSON.stringify(data)))
    .catch(console.error);
