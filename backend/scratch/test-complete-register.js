async function run() {
  try {
    const res = await fetch('http://localhost:3000/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Varun Sehgal',
        username: 'VarunX',
        email: 'varun@arenax.gg',
        phone: '9399361193',
        password: 'securepassword123',
        mobileCode: '626388' // Matches the OTP generated in local-mock-db.json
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
