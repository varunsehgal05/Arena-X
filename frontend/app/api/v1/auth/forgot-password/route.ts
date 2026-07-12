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

    const phoneVariants = identifier.includes("@") ? [] : [identifier, `+91${identifier}`, identifier.replace(/^\+91/, ""), `+${identifier.replace(/\D/g, "")}`, identifier.replace(/\D/g, "")].filter(Boolean);
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier.toLowerCase() },
          { email: identifier.toLowerCase() },
          ...phoneVariants.map(p => ({ phone: p })),
        ],
      },
    });

    if (!user) {
      return error("User not found.");
    }

    let target = "";
    const otpType: "FORGOT_PASSWORD" = "FORGOT_PASSWORD";

    if (method === "email") {
      if (!user.email) {
        return error("No registered email address found for this user.");
      }
      target = user.email;
    } else {
      if (!user.phone) {
        return error("No registered phone number found for this user.");
      }
      target = user.phone;
    }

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
