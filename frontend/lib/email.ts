import nodemailer from "nodemailer";

const getTransporter = () => {
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return null;
};

const sendResendEmail = async (to: string, subject: string, html: string, text: string) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Arena X <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
        text
      })
    });
    if (!res.ok) {
      console.error("Resend API error:", await res.text());
    } else {
      console.log(`[RESEND] Successfully sent email to ${to}`);
    }
    return res.ok;
  } catch (err) {
    console.error("Resend API failed:", err);
    return false;
  }
};

const buildEmailTemplate = (subject: string, bodyContent: string, otpCode?: string) => {
  let contentHtml = '';
  if (otpCode) {
    contentHtml = `
      <h2 style="color: #e8eaf0; font-size: 20px; font-weight: 600; margin: 0 0 8px; font-family: Inter, Arial, sans-serif;">Verification Code</h2>
      <p style="color: #8899aa; font-size: 14px; margin: 0 0 24px; line-height: 1.6; font-family: Inter, Arial, sans-serif;">
        ${bodyContent}
      </p>
      <div style="background-color: #0d1117; border: 1px solid #1e3a4a; border-radius: 10px; padding: 24px 16px; text-align: center; margin: 0 0 24px;">
        <div style="color: #00e5cc; font-size: 36px; font-weight: 700; letter-spacing: 14px; font-family: monospace; margin: 0;">
          ${otpCode.split('').join('  ')}
        </div>
        <div style="color: #445566; font-size: 12px; margin: 10px 0 0; font-family: Inter, Arial, sans-serif;">Valid for 10 minutes only</div>
      </div>
    `;
  } else {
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

export async function sendOtpEmail(to: string, otp: string, purpose: "REGISTER" | "FORGOT_PASSWORD" | "EMAIL_VERIFY" | "WITHDRAW_CONFIRM") {
  const text = `Your Arena X verification code is: ${otp}. Valid for 10 minutes.`;
  const subject = "Arena X — OTP Verification Code";

  console.log(`[EMAIL] sendOtpEmail to ${to}: otp=${otp}, purpose=${purpose}`);

  const transporter = getTransporter();
  if (transporter) {
    const html = buildEmailTemplate(subject, text, otp);
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  }
}

export async function sendStrikeEmail(to: string, username: string, strikeNumber: 1 | 2 | 3, blockedContent?: string) {
  const subject = strikeNumber === 3 ? "Your Arena X account has been suspended" : `Arena X Safety Warning — Strike ${strikeNumber} of 3`;
  const text = `Hi ${username}, your account has received Strike ${strikeNumber} of 3 due to violation of conduct rules.${blockedContent ? ` Reason/Content: ${blockedContent}` : ''}`;

  console.log(`[EMAIL] sendStrikeEmail to ${to}: username=${username}, strike=${strikeNumber}`);

  const transporter = getTransporter();
  if (transporter) {
    const html = buildEmailTemplate(subject, text);
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  }
}

export async function sendBanEmail(to: string, username: string, reason?: string) {
  const subject = "Your Arena X account has been permanently suspended";
  const text = `Hi ${username}, your account has been permanently suspended. Reason: ${reason || 'Terms of Service Violation'}`;

  console.log(`[EMAIL] sendBanEmail to ${to}: username=${username}, reason=${reason}`);

  const transporter = getTransporter();
  if (transporter) {
    const html = buildEmailTemplate(subject, text);
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  }
}

export async function sendWithdrawalApprovedEmail(to: string, username: string, amount: number, withdrawalId: string) {
  const subject = `Your Arena X withdrawal of ₹${amount.toFixed(2)} has been approved`;
  const text = `Hi ${username}, your withdrawal request ${withdrawalId} for ₹${amount.toFixed(2)} has been approved and processed.`;

  console.log(`[EMAIL] sendWithdrawalApprovedEmail to ${to}: amount=${amount}`);

  const html = buildEmailTemplate(subject, text);
  const transporter = getTransporter();
  if (transporter) {
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  } else if (process.env.RESEND_API_KEY) {
    return sendResendEmail(to, subject, html, text);
  } else {
    console.warn("[EMAIL] No SMTP or RESEND_API_KEY configured for withdrawal approval email.");
  }
}

export async function sendWithdrawalRejectedEmail(to: string, username: string, amount: number, reason: string, withdrawalId: string) {
  const subject = `Your Arena X withdrawal of ₹${amount.toFixed(2)} was rejected`;
  const text = `Hi ${username}, your withdrawal request ${withdrawalId} for ₹${amount.toFixed(2)} was rejected. Reason: ${reason}`;

  console.log(`[EMAIL] sendWithdrawalRejectedEmail to ${to}: amount=${amount}, reason=${reason}`);

  const html = buildEmailTemplate(subject, text);
  const transporter = getTransporter();
  if (transporter) {
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  } else if (process.env.RESEND_API_KEY) {
    return sendResendEmail(to, subject, html, text);
  } else {
    console.warn("[EMAIL] No SMTP or RESEND_API_KEY configured for withdrawal rejected email.");
  }
}

export async function sendPrizeWonEmail(to: string, username: string, tournamentName: string, place: number, amount: number) {
  const subject = `Congratulations! You won ₹${amount.toFixed(2)} in ${tournamentName}`;
  const text = `Hi ${username}, congratulations on winning ₹${amount.toFixed(2)} for securing Rank #${place} in the tournament: ${tournamentName}!`;

  console.log(`[EMAIL] sendPrizeWonEmail to ${to}: tournament=${tournamentName}, amount=${amount}`);

  const transporter = getTransporter();
  if (transporter) {
    const html = buildEmailTemplate(subject, text);
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  }
}

export async function sendWelcomeEmail(to: string, username: string) {
  const subject = "Welcome to Arena X!";
  const text = `Welcome to the Arena, ${username}! You have successfully created your Arena X account. Get ready to compete in high-stakes tournaments, challenge other squads in scrims, and rank up the global leaderboard.`;

  console.log(`[EMAIL] sendWelcomeEmail to ${to}: username=${username}`);

  const transporter = getTransporter();
  if (transporter) {
    const html = buildEmailTemplate(subject, text);
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  }
}

export async function sendGenericEmail(to: string, subject: string, html: string, text?: string) {
  console.log(`[EMAIL] sendGenericEmail to ${to}: subject=${subject}`);

  const transporter = getTransporter();
  if (transporter) {
    return transporter.sendMail({
      from: process.env.SMTP_FROM || `"Arena X" <${process.env.SMTP_USER}>`,
      replyTo: process.env.SMTP_USER,
      to,
      subject,
      text: text || "",
      html,
    });
  } else {
    throw new Error("SMTP Transporter not configured in frontend.");
  }
}
