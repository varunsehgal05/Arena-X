const nodemailer = require('nodemailer');
require('dotenv').config({ path: './backend/.env' });

async function testEmail() {
  console.log('SMTP Config:', {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: '***'
  });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: `"ARENA X" <${process.env.SMTP_USER}>`,
      to: 'varunsehgal05@gmail.com', // Let's send to owner's/tester's email
      subject: 'ARENA X — SMTP Inbox Delivery Test',
      text: 'This email is sent via Gmail SMTP and should land directly in your inbox.',
      html: '<h3>ARENA X SMTP Test</h3><p>This email is sent via Gmail SMTP and should land directly in your inbox.</p>'
    });
    console.log('✅ Email sent successfully. MessageId:', info.messageId);
  } catch (err) {
    console.error('❌ SMTP send failed:', err);
  }
}

testEmail();
