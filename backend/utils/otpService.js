const https = require('https');
const http = require('http');

/**
 * OTP Service wrapper — uses the free hosted otp-service API
 * (https://github.com/sauravhathi/otp-service) to generate and verify
 * email-based OTPs. Falls back to internal otpManager + SMTP if unavailable.
 *
 * API Base: https://otp-service-beta.vercel.app
 * Endpoints:
 *   POST /api/otp/generate  { email, type, organization, subject }
 *   POST /api/otp/verify    { email, otp }
 */

const OTP_SERVICE_BASE = process.env.OTP_SERVICE_URL || 'https://otp-service-beta.vercel.app';

/**
 * Make a JSON POST request to the hosted OTP service.
 * @param {string} path - API path (e.g. /api/otp/generate)
 * @param {object} body - JSON body
 * @returns {Promise<object>}
 */
function apiPost(path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, OTP_SERVICE_BASE);
    const postData = JSON.stringify(body);
    const isHttps = url.protocol === 'https:';
    const lib = isHttps ? https : http;

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
      timeout: 15000,
    };

    const req = lib.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.message || parsed.error || `OTP Service HTTP ${res.statusCode}`));
          }
        } catch (err) {
          reject(new Error(`Failed to parse OTP Service response: ${responseBody.slice(0, 200)}`));
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.on('timeout', () => { req.destroy(); reject(new Error('OTP Service request timed out')); });
    req.write(postData);
    req.end();
  });
}

/**
 * Generate an OTP and send it to the user's email via the hosted service.
 * @param {string} email - Recipient email address
 * @param {string} [subject] - Email subject line
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function generateOtp(email, subject) {
  try {
    const result = await apiPost('/api/otp/generate', {
      email: email.toLowerCase(),
      type: 'numeric',
      organization: 'ARENA X',
      subject: subject || 'ARENA X — Your Verification Code',
    });
    console.log(`✅ [OTP Service] OTP sent to ${email}`);
    return { success: true, message: result.message || 'OTP sent successfully' };
  } catch (err) {
    console.error(`❌ [OTP Service] Generate failed for ${email}:`, err.message);
    // Fall back to internal OTP system
    return fallbackGenerate(email, subject);
  }
}

/**
 * Verify an OTP code against the hosted service.
 * @param {string} email - Email address used during generation
 * @param {string} otp - The OTP code to verify
 * @returns {Promise<boolean>}
 */
async function verifyOtp(email, otp) {
  try {
    const result = await apiPost('/api/otp/verify', {
      email: email.toLowerCase(),
      otp: otp.trim(),
    });
    console.log(`✅ [OTP Service] OTP verified for ${email}`);
    return true;
  } catch (err) {
    console.error(`❌ [OTP Service] Verify failed for ${email}:`, err.message);
    // Fall back to internal OTP system
    return fallbackVerify(email, otp);
  }
}

// ─── Fallback: use internal otpManager + SMTP ──────────────────────────────

async function fallbackGenerate(email, subject) {
  console.log('⚠️ [OTP Service] Falling back to internal OTP + SMTP...');
  try {
    const otpManager = require('./otpManager');
    const { sendMockEmail } = require('./notifications');
    const otpCode = await otpManager.generateAndStore(email.toLowerCase(), 'registration_email', 600);
    await sendMockEmail(
      email.toLowerCase(),
      subject || 'ARENA X — Your Verification Code',
      `Your ARENA X verification code is: ${otpCode}. Valid for 10 minutes.`
    );
    return { success: true, message: 'Verification code sent (fallback)' };
  } catch (fallbackErr) {
    console.error('❌ [OTP Service] Fallback also failed:', fallbackErr.message);
    throw new Error('Failed to send verification code. Please try again.');
  }
}

async function fallbackVerify(email, otp) {
  console.log('⚠️ [OTP Service] Falling back to internal OTP verify...');
  try {
    const otpManager = require('./otpManager');
    return await otpManager.verify(email.toLowerCase(), otp.trim(), 'registration_email');
  } catch (fallbackErr) {
    console.error('❌ [OTP Service] Fallback verify failed:', fallbackErr.message);
    return false;
  }
}

module.exports = {
  generateOtp,
  verifyOtp,
};
