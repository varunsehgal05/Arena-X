import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/render";
import { WarningEmail } from "@/emails/WarningEmail";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { to, name, warningNumber, content, isBanned, type } = body;

    if (!to || !name) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    // 1. Render the React Email template to HTML
    const html = await render(
      WarningEmail({
        name,
        warningNumber: Number(warningNumber || 0),
        content: content || "",
        isBanned: !!isBanned,
        type: type || "PROFANITY",
      })
    );

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("[Email Mock] RESEND_API_KEY not defined. Email content logged below:");
      console.log(`[Email Mock] To: ${to}`);
      console.log(`[Email Mock] Subject: Arena X Security Notice`);
      console.log(`[Email Mock] Body:\n`, html.slice(0, 500) + "...\n");
      return NextResponse.json({ success: true, message: "Email logged in development mode" });
    }

    // 2. Dispatch via Resend API
    const from = process.env.EMAIL_FROM || "Arena X <onboarding@resend.dev>";
    const subject = isBanned
      ? `🚨 Arena X — Account Banned due to Safety Violations`
      : `⚠️ Arena X — Content Warning Strike ${warningNumber}/3`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });

    const resData = await res.json();
    if (!res.ok) {
      console.error("Resend API dispatch error:", resData);
      return NextResponse.json({ success: false, error: resData }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: resData.id });
  } catch (err: any) {
    console.error("Email API endpoint error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
