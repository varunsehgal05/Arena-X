// ============================================================
// ARENA X — Forgot Password API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAndSendOtp } from "@/lib/otp-service";
import { forgotPasswordSchema } from "@/lib/validators";
import { validate, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(forgotPasswordSchema, body);
    if (validationResult.error) return validationResult.error;

    const { identifier, method } = validationResult.data;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier.toLowerCase() },
          { email: identifier.toLowerCase() },
        ],
      },
    });

    if (!user) {
      return error("User not found.");
    }

    const otpType: "FORGOT_PASSWORD" = "FORGOT_PASSWORD";

    if (!user.email) {
      return error("No registered email address found for this user.");
    }
    const target = user.email;

    const otpResult = await createAndSendOtp(target, otpType, user.id);
    if (!otpResult.success) {
      return error(otpResult.message);
    }

    return success({
      message: `Verification code sent to your registered ${method}.`,
      target,
      method,
      otpCode: otpResult.code,
    });

  } catch (err: any) {
    console.error("Forgot Password Error:", err);
    return error("Internal server error during password reset request", 500);
  }
}
