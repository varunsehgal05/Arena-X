// ============================================================
// ARENA X — Email Relay API Route
// ============================================================

import { NextRequest } from "next/server";
import { sendGenericEmail } from "@/lib/email";
import { success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { to, subject, html, text, secret } = body;

    // Check authorization key
    const configuredKey = process.env.EMAIL_RELAY_KEY;
    if (!configuredKey || secret !== configuredKey) {
      console.warn("[EMAIL RELAY] Unauthorized attempt or missing key");
      return error("Unauthorized.", 401);
    }

    if (!to || !subject || !html) {
      return error("Missing parameters: to, subject, and html are required.", 400);
    }

    console.log(`[EMAIL RELAY] Dispatching email to: ${to}`);
    await sendGenericEmail(to, subject, html, text);

    return success({ message: "Email sent successfully via relay." });
  } catch (err: any) {
    console.error("Email relay error:", err);
    return error(err.message || "Failed to send email via relay.", 500);
  }
}
