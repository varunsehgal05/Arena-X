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
    connectionTimeout: 10000, // 10s to establish connection
    greetingTimeout: 10000,   // 10s for SMTP greeting
    socketTimeout: 15000,     // 15s for socket inactivity
  });
}

const buildEmailTemplate = (subject, bodyContent) => {
  let isOtp = false;
  let otpCode = '';
  
  // Try to extract 6-digit or 4-digit OTP code
  const otpMatch = bodyContent.match(/\b\d{6}\b/) || bodyContent.match(/\b\d{4}\b/);
  if (otpMatch) {
    isOtp = true;
    otpCode = otpMatch[0];
  }

  let contentHtml = '';
  if (isOtp) {
    contentHtml = `
      <h2 style="color: #e8eaf0; font-size: 20px; font-weight: 600; margin: 0 0 8px; font-family: Inter, Arial, sans-serif;">Verification Code</h2>
      <p style="color: #8899aa; font-size: 14px; margin: 0 0 24px; line-height: 1.6; font-family: Inter, Arial, sans-serif;">
        ${bodyContent.replace(otpCode, '<strong>' + otpCode + '</strong>')}
      </p>
      <div style="background-color: #0d1117; border: 1px solid #1e3a4a; border-radius: 10px; padding: 24px 16px; text-align: center; margin: 0 0 24px;">
        <div style="color: #00e5cc; font-size: 36px; font-weight: 700; letter-spacing: 14px; font-family: monospace; margin: 0;">
          ${otpCode.split('').join('  ')}
        </div>
        <div style="color: #445566; font-size: 12px; margin: 10px 0 0; font-family: Inter, Arial, sans-serif;">Valid for 10 minutes only</div>
      </div>
    `;
  } else {
    // Standard welcome/strike/announcement email
    contentHtml = `
      <h2 style="color: #e8eaf0; font-size: 18px; font-weight: 600; margin: 0 0 12px; font-family: Inter, Arial, sans-serif;">${subject}</h2>
      <p style="color: #8899aa; font-size: 14px; line-height: 1.7; margin: 0 0 12px; font-family: Inter, Arial, sans-serif;">
        ${bodyContent.replace(/\n/g, '<br>')}
      </p>
    `;
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { background-color: #0a0a14; font-family: 'Inter', Arial, sans-serif; margin: 0; padding: 0; }
  </style>
</head>
<body style="background-color: #0a0a14; font-family: 'Inter', Arial, sans-serif; margin: 0; padding: 0;">
  <div style="max-width: 520px; margin: 0 auto; padding: 40px 0;">
    <div style="background-color: #0d0d1a; border-bottom: 2px solid #00e5cc; padding: 24px 32px; text-align: center;">
      <div style="color: #00e5cc; font-size: 22px; font-weight: 700; letter-spacing: 4px; margin: 0;">ARENA X</div>
      <div style="color: #334455; font-size: 10px; letter-spacing: 3px; margin: 4px 0 0;">COMPETITIVE ESPORTS PLATFORM</div>
    </div>
    <div style="padding: 32px 32px 24px; background-color: #0f0f1e;">
      ${contentHtml}
      <hr style="border: 0; border-top: 1px solid #1a2a3a; margin: 20px 0;">
      <p style="color: #556677; font-size: 12px; line-height: 1.6; margin: 0; font-family: Inter, Arial, sans-serif;">
        Never share your account details or verification codes with anyone. Arena X support will never ask for your password.
      </p>
    </div>
    <div style="background-color: #0a0a14; padding: 20px 32px; text-align: center; border-top: 1px solid #1a2a3a;">
      <p style="color: #334455; font-size: 11px; margin: 0 0 4px; font-family: Inter, Arial, sans-serif;">Arena X · Competitive Esports Platform</p>
      <p style="color: #334455; font-size: 11px; margin: 0; font-family: Inter, Arial, sans-serif;">Do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

const { sendResendEmail } = require('./resend');

async function sendEmail(to, subject, body) {
  console.log(`\n==================================================`);
  console.log(`📩 [SENDING EMAIL]`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body: ${body}`);
  console.log(`==================================================\n`);

  const html = buildEmailTemplate(subject, body);

  // Try sending via Netlify HTTP Email Relay (bypasses Render SMTP port blocking)
  if (process.env.EMAIL_RELAY_URL && process.env.EMAIL_RELAY_KEY && process.env.NODE_ENV !== 'test') {
    try {
      console.log(`📡 [EMAIL RELAY] Attempting relay to ${process.env.EMAIL_RELAY_URL}`);
      const res = await fetch(process.env.EMAIL_RELAY_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          to,
          subject,
          html,
          text: body,
          secret: process.env.EMAIL_RELAY_KEY
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        console.log(`📧 [EMAIL RELAY SENT] Successfully sent email to ${to} via relay`);
        return data;
      } else {
        console.error(`❌ [EMAIL RELAY FAILED] Relay responded with error:`, data.message || res.statusText);
      }
    } catch (err) {
      console.error(`❌ [EMAIL RELAY FAILED] Error:`, err.message);
    }
  }

  // Try sending via Resend API (HTTP-based, not blocked by Render)
  if (process.env.RESEND_API_KEY && process.env.NODE_ENV !== 'test') {
    try {
      const res = await sendResendEmail({ to, subject, html });
      if (res && res.id) {
        console.log(`📧 [RESEND EMAIL SENT] MessageId: ${res.id}`);
        return res;
      }
    } catch (err) {
      console.error(`❌ [RESEND EMAIL FAILED] Error:`, err.message);
    }
  }

  // Fallback to standard SMTP if Resend is not configured or failed
  if (transporter && process.env.NODE_ENV !== 'test') {
    try {
      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || `"ARENA X" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text: body,
        html,
      });
      console.log(`📧 [SMTP EMAIL SENT] MessageId: ${info.messageId}`);
      return info;
    } catch (err) {
      console.error(`❌ [SMTP EMAIL FAILED] Error:`, err.message);
    }
  }
}

function sendSMS(to, body) {
  console.log(`\n==================================================`);
  console.log(`📱 [SENDING SMS / WHATSAPP]`);
  console.log(`To: ${to}`);
  console.log(`Message: ${body}`);
  console.log(`==================================================\n`);
}

module.exports = {
  sendEmail,
  sendSMS,
  sendMockEmail: sendEmail, // Backward compatibility alias
  sendMockSMS: sendSMS,     // Backward compatibility alias
};
