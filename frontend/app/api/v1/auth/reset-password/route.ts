// ============================================================
// ARENA X — Reset Password API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validators";
import { validate, success, error } from "@/lib/api-helpers";
import { verifyOtpCode } from "@/lib/otp-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(resetPasswordSchema, body);
    if (validationResult.error) return validationResult.error;

    const { identifier, code, newPassword } = validationResult.data;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier.toLowerCase() },
          { email: identifier.toLowerCase() },
          { phone: identifier },
        ],
      },
    });

    if (!user) {
      return error("User not found.");
    }

    const isEmail = user.email && identifier.toLowerCase() === user.email.toLowerCase();
    const isPhone = user.phone && identifier === user.phone;
    const target = isEmail ? user.email! : (isPhone ? user.phone! : (user.phone || user.email));

    if (!target) {
      return error("No active contact method found to verify.");
    }

    const otpVerification = await verifyOtpCode(target, "FORGOT_PASSWORD", code);
    if (!otpVerification.success) {
      return error(otpVerification.message);
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          loginAttempts: 0,
          lockUntil: null,
        },
      }),
      prisma.refreshToken.deleteMany({
        where: { userId: user.id },
      }),
    ]);

    return success({
      message: "Password reset successfully. You can now log in with your new password.",
    });

  } catch (err: any) {
    console.error("Reset Password Error:", err);
    return error("Internal server error resetting password", 500);
  }
}
