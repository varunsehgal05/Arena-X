const axios = require('axios');
const fs = require('fs');

const API_URL = 'https://arena-x-pn24.onrender.com/api';
const ACCOUNTS_TO_CREATE = 20;
const BATCH_SIZE = 5; // Rate limit is 5 per 15 minutes
const DELAY_BETWEEN_BATCHES_MS = 15 * 60 * 1000 + 10000; // 15 mins + 10s buffer
const ACCOUNTS_FILE = 'generated_accounts.json';

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function getDomain() {
  const res = await axios.get('https://api.mail.tm/domains');
  return res.data['hydra:member'][0].domain;
}

async function createMailAccount(address, password) {
  const res = await axios.post('https://api.mail.tm/accounts', {
    address,
    password
  });
  return res.data;
}

async function getToken(address, password) {
  const res = await axios.post('https://api.mail.tm/token', {
    address,
    password
  });
  return res.data.token;
}

async function getOTP(token) {
  console.log('   Waiting for OTP email...');
  for (let i = 0; i < 15; i++) {
    await delay(3000);
    const msgs = await axios.get('https://api.mail.tm/messages', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (msgs.data['hydra:member'].length > 0) {
      const msgId = msgs.data['hydra:member'][0].id;
      const msg = await axios.get(`https://api.mail.tm/messages/${msgId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Extract 6 digit code
      const match = msg.data.text.match(/\b\d{6}\b/);
      if (match) return match[0];
    }
  }
  throw new Error("OTP not received in time");
}

async function registerAccount(index) {
  const password = 'Password123!';
  const domain = await getDomain();
  const username = `arena_bot_${Date.now()}_${index}`;
  const email = `${username}@${domain}`;
  
  console.log(`[Account ${index}/${ACCOUNTS_TO_CREATE}] Preparing ${email}...`);
  
  // 1. Create Mail.tm account
  await createMailAccount(email, password);
  const mailToken = await getToken(email, password);
  
  // 2. Request OTP from Arena-X API
  try {
    await axios.post(`${API_URL}/auth/register/send-otp`, { email, type: 'email' });
  } catch (err) {
    if (err.response?.status === 429) {
       console.log("   Rate limit hit! Halting this batch.");
       return null;
    }
    throw new Error(`Failed to send OTP: ${err.message}`);
  }
  
  // 3. Fetch OTP
  const otp = await getOTP(mailToken);
  console.log(`   Received OTP: ${otp}`);
  
  // 4. Register on Arena-X
  try {
    const regRes = await axios.post(`${API_URL}/auth/register`, {
      name: `Bot Alpha ${index}`,
      username: username,
      email: email,
      password: password,
      phone: `99999${index.toString().padStart(5, '0')}`,
      mobileCode: otp
    });
    console.log(`   ✅ Successfully registered: ${username}`);
    return { username, email, password, token: regRes.data.token };
  } catch (err) {
    console.error(`   ❌ Failed to register: ${err.response?.data?.message || err.message}`);
    return null;
  }
}

async function main() {
  console.log(`🚀 Starting Slow-Burn Registration of ${ACCOUNTS_TO_CREATE} accounts!`);
  console.log(`⚠️ Note: We will pause for 15 minutes after every ${BATCH_SIZE} accounts to respect the rate limit.`);
  
  let accounts = [];
  if (fs.existsSync(ACCOUNTS_FILE)) {
    accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
    console.log(`Loaded ${accounts.length} existing accounts from previous runs.`);
  }

  for (let i = accounts.length + 1; i <= ACCOUNTS_TO_CREATE; i++) {
    const acc = await registerAccount(i);
    if (acc) {
      accounts.push(acc);
      fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));
    } else {
      console.log(`\n⏳ Rate Limit Reached! Pausing for 15 minutes... (${new Date().toLocaleTimeString()})`);
      await delay(DELAY_BETWEEN_BATCHES_MS);
      i--; // Retry this index
    }
  }
  
  console.log("🏁 All 20 accounts generated successfully!");
  console.log(`Check ${ACCOUNTS_FILE} for the credentials!`);
}

main();
