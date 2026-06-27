// ============================================================
// ARENA X — Profile Send Email Verification OTP API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { createAndSendOtp } from "@/lib/otp-service";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { email } = body;

    const user = await prisma.user.findUnique({
      where: { id: auth.user.userId },
    });

    if (!user) {
      return error("User not found", 404);
    }

    const targetEmail = email ? email.toLowerCase() : user.email;

    if (!targetEmail) {
      return error("Email address is required.");
    }

    if (email && email.toLowerCase() !== user.email?.toLowerCase()) {
      const existingUser = await prisma.user.findFirst({
        where: { email: email.toLowerCase() },
      });
      if (existingUser) {
        return error("Email address is already in use by another user.");
      }
    }

    const otpResult = await createAndSendOtp(targetEmail, "VERIFY_EMAIL", user.id);
    if (!otpResult.success) {
      return error(otpResult.message);
    }

    return success({
      message: "Verification code sent to your email.",
      email: targetEmail,
      otpCode: otpResult.code,
    });

  } catch (err: any) {
    console.error("Profile Send Email OTP Error:", err);
    return error("Internal server error sending email verification code", 500);
  }
}
