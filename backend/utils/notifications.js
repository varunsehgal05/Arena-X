const nodemailer = require('nodemailer');

// Create SMTP transporter if credentials are provided in env
let transporter = null;
if (
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendMockEmail(to, subject, body) {
  console.log(`\n==================================================`);
  console.log(`📩 [MOCK EMAIL]`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body: ${body}`);
  console.log(`==================================================\n`);

  if (transporter && process.env.NODE_ENV !== 'test') {
    try {
      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || `"ARENA X" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text: body,
      });
      console.log(`📧 [SMTP EMAIL SENT] MessageId: ${info.messageId}`);
      return info;
    } catch (err) {
      console.error(`❌ [SMTP EMAIL FAILED] Error:`, err.message);
    }
  }
}

function sendMockSMS(to, body) {
  console.log(`\n==================================================`);
  console.log(`📱 [MOCK SMS / WHATSAPP]`);
  console.log(`To: ${to}`);
  console.log(`Message: ${body}`);
  console.log(`==================================================\n`);
}

module.exports = {
  sendMockEmail,
  sendMockSMS,
};
