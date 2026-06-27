// ============================================================
// ARENA X — Registration Send Email OTP API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAndSendOtp } from "@/lib/otp-service";
import { error, success } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { email } = body;

    if (!email) {
      return error("Email address is required.");
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return error("Email is already registered.");
    }

    const otpResult = await createAndSendOtp(email.toLowerCase(), "REGISTER_EMAIL");
    if (!otpResult.success) {
      return error(otpResult.message);
    }

    return success({
      message: "OTP sent successfully to your email.",
      otpCode: otpResult.code,
    });

  } catch (err: any) {
    console.error("Send Email OTP Error:", err);
    return error("Internal server error sending OTP", 500);
  }
}
