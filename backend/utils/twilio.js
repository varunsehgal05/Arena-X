const https = require('https');
const querystring = require('querystring');

/**
 * Sends a message via Twilio API (either SMS or WhatsApp).
 * If Twilio credentials are not set, it logs to the console and simulates success.
 * @param {string} to - Destination phone number (e.g. +919876543210)
 * @param {string} body - The text body to send
 * @param {boolean} isWhatsApp - Whether to send via WhatsApp channel
 * @returns {Promise<object>}
 */
function sendTwilioMessage(to, body, isWhatsApp = false) {
  return new Promise((resolve, reject) => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromPhone = process.env.TWILIO_PHONE_NUMBER;
    const fromWhatsApp = process.env.TWILIO_WHATSAPP_NUMBER;

    if (!accountSid || !authToken || (isWhatsApp ? !fromWhatsApp : !fromPhone)) {
      console.log('--- [MOCK SMS/WHATSAPP SERVICE] ---');
      console.log(`To: ${to}`);
      console.log(`Channel: ${isWhatsApp ? 'WhatsApp' : 'SMS'}`);
      console.log(`Body: ${body}`);
      console.log('-----------------------------------');
      return resolve({ sid: 'MOCK_MSG_' + Math.random().toString(36).slice(2, 9), status: 'sent', mock: true });
    }

    const fromVal = isWhatsApp ? `whatsapp:${fromWhatsApp}` : fromPhone;
    const toVal = isWhatsApp ? `whatsapp:${to}` : to;

    const postData = querystring.stringify({
      To: toVal,
      From: fromVal,
      Body: body
    });

    const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');

    const options = {
      hostname: 'api.twilio.com',
      port: 443,
      path: `/2010-04-01/Accounts/${accountSid}/Messages.json`,
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.message || `Twilio HTTP Error ${res.statusCode}`));
          }
        } catch (err) {
          reject(new Error(`Failed to parse Twilio response: ${responseBody}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(postData);
    req.end();
  });
}

module.exports = {
  sendTwilioMessage
};
