async function run() {
  try {
    const res = await fetch('http://localhost:3000/api/v1/auth/register/send-phone-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phone: '9399361193',
        username: 'THEYCALLMENOOB'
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
