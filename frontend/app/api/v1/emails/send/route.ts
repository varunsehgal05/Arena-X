import { NextRequest, NextResponse } from "next/server";
import { sendStrikeEmail, sendBanEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { to, name, warningNumber, content, isBanned } = body;

    if (!to || !name) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    if (isBanned || Number(warningNumber) >= 3) {
      await sendBanEmail(to, name, `Accumulated warning strike limit exceeded. Blocked message: "${content || ""}"`);
    } else {
      const strikeNum = Math.min(Math.max(Number(warningNumber || 1), 1), 2) as 1 | 2;
      await sendStrikeEmail(to, name, strikeNum, content || "");
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Email API endpoint error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
