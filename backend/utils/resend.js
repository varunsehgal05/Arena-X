// ============================================================
// ARENA X — Resend Email Dispatcher
// ============================================================

const fetch = globalThis.fetch || require('node-fetch'); // Fallback if old Node

/**
 * Sends an email warning or alert using Resend REST API.
 * @param {object} params - parameters
 * @param {string} params.to - recipient email
 * @param {string} params.subject - email subject
 * @param {string} params.html - email body HTML
 */
async function sendResendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not defined. Skipping email dispatch.");
    return;
  }

  // Resend requires verified domain for custom sender, fallback to onboarding@resend.dev if testing
  const from = process.env.EMAIL_FROM || "Arena X <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html
      })
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Resend API error:", data);
    } else {
      console.log(`Resend email sent successfully to ${to}, ID: ${data.id}`);
    }
    return data;
  } catch (err) {
    console.error("Failed to dispatch email via Resend:", err);
  }
}

module.exports = {
  sendResendEmail
};
