async function run() {
  try {
    const res = await fetch('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        identifier: 'varunx',
        password: 'securepassword123'
      })
    });
    console.log('Status:', res.status);
    const json = await res.json();
    console.log('JSON:', json);
  } catch (err) {
    console.error('Error:', err);
  }
}

run();
