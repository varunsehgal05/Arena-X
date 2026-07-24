// ============================================================
// ARENA X — 2FA Verification API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { signAccessToken, signRefreshToken, setAuthCookies, hashToken } from "@/lib/auth";
import { verify2FASchema } from "@/lib/validators";
import { validate, success, error } from "@/lib/api-helpers";
import { verifyOtpCode } from "@/lib/otp-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(verify2FASchema, body);
    if (validationResult.error) return validationResult.error;

    const { userId, code } = validationResult.data;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return error("User not found.");
    }

    if (!user.email) {
      return error("No registered email address found for 2FA.");
    }

    const otpVerification = await verifyOtpCode(user.email, "LOGIN_2FA", code);
    if (!otpVerification.success) {
      return error(otpVerification.message);
    }

    const accessToken = await signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = await signRefreshToken({ userId: user.id });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    await setAuthCookies(accessToken, refreshToken);

    const { password: _, ...userWithoutPassword } = user;

    return success({
      message: "2FA authentication successful",
      user: userWithoutPassword,
      token: accessToken,
    });

  } catch (err: any) {
    console.error("2FA Verification Error:", err);
    return error("Internal server error during 2FA verification", 500);
  }
}
