const otpManager = require('./otpManager');
const { sendMockEmail } = require('./notifications');

/**
 * Generate an OTP and send it to the user's email via the internal SMTP / mock service.
 * The email is dispatched in the background so the API responds immediately.
 * @param {string} email - Recipient email address
 * @param {string} [subject] - Email subject line
 * @param {string} [customCode] - Optional custom code to send instead of generating a new one
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function generateOtp(email, subject, customCode = null) {
  try {
    let otpCode = customCode;
    if (!otpCode) {
      otpCode = await otpManager.generateAndStore(email.toLowerCase(), 'registration_email', 600);
    }

    // Fire-and-forget: send the email in the background so the API doesn't hang
    // if SMTP is slow or unreachable (e.g. Render free tier).
    sendMockEmail(
      email.toLowerCase(),
      subject || 'ARENA X — Your Verification Code',
      `Your ARENA X verification code is: ${otpCode}. Valid for 10 minutes.`
    ).catch((err) => {
      console.error('❌ [OTP Email] Background email dispatch failed:', err.message);
    });

    return { success: true, message: 'Verification code sent.' };
  } catch (err) {
    console.error('❌ [OTP Service] OTP generation failed:', err.message);
    throw new Error('Failed to send verification code. Please try again.');
  }
}

/**
 * Verify an OTP code against the internal Redis/Memory store.
 * @param {string} email - Email address used during generation
 * @param {string} otp - The OTP code to verify
 * @returns {Promise<boolean>}
 */
async function verifyOtp(email, otp) {
  try {
    return await otpManager.verify(email.toLowerCase(), otp.trim(), 'registration_email');
  } catch (err) {
    console.error('❌ [OTP Service] OTP verification failed:', err.message);
    return false;
  }
}

module.exports = {
  generateOtp,
  verifyOtp,
};
