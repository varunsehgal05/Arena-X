// ============================================================
// ARENA X — Profile Verify Email Verification OTP API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { verifyOtpCode } from "@/lib/otp-service";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { code, email } = body;

    if (!code) {
      return error("Verification code is required.");
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.user.userId },
    });

    if (!user) {
      return error("User not found", 404);
    }

    const targetEmail = email ? email.toLowerCase() : user.email;

    if (!targetEmail) {
      return error("No active email to verify.");
    }

    const otpVerification = await verifyOtpCode(targetEmail, "VERIFY_EMAIL", code);
    if (!otpVerification.success) {
      return error(otpVerification.message);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        email: targetEmail,
      },
    });

    const { password: _, ...userWithoutPassword } = updatedUser;

    return success({
      message: "Email verified successfully.",
      user: userWithoutPassword,
    });

  } catch (err: any) {
    console.error("Profile Verify Email OTP Error:", err);
    return error("Internal server error verifying email", 500);
  }
}
