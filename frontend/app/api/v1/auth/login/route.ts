// ============================================================
// ARENA X — User Login API Route
// Secure: Lockout logic, password validation, 2FA challenge, cookies
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signAccessToken, signRefreshToken, setAuthCookies, hashToken } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { validate, success, error } from "@/lib/api-helpers";
import { createAndSendOtp } from "@/lib/otp-service";

const LOCKOUT_MINUTES = 15;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    
    // Validate login input
    const validationResult = await validate(loginSchema, body);
    if (validationResult.error) return validationResult.error;

    const { identifier, password } = validationResult.data;

    // Find user by username, email, or phone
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
      return error("Invalid credentials.");
    }

    if (user.banned) {
      return error(user.bannedReason || "Your account has been permanently suspended.", 403);
    }

    const now = new Date();

    // 1. Lockout check
    if (user.lockUntil && user.lockUntil > now) {
      const remainingSeconds = Math.ceil((user.lockUntil.getTime() - now.getTime()) / 1000);
      const remainingMinutes = Math.ceil(remainingSeconds / 60);
      return error(`Account is locked due to multiple failed login attempts. Try again in ${remainingMinutes} minutes.`);
    }

    // 2. Validate password
    const isMatch = await verifyPassword(password, user.password);

    if (!isMatch) {
      const newAttempts = user.loginAttempts + 1;
      let lockUntil: Date | null = null;
      let message = "Invalid credentials.";

      if (newAttempts >= 5) {
        lockUntil = new Date(now.getTime() + LOCKOUT_MINUTES * 60 * 1000);
        message = `Too many failed attempts. Your account has been locked for ${LOCKOUT_MINUTES} minutes.`;
      } else if (newAttempts >= 3) {
        message = "Invalid credentials. Captcha verification required on your next attempt.";
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          loginAttempts: newAttempts,
          ...(lockUntil ? { lockUntil } : {}),
        },
      });

      return NextResponse.json({
        success: false,
        message,
        requireCaptcha: newAttempts >= 3,
      }, { status: 400 });
    }

    // 3. Reset login attempts on success
    await prisma.user.update({
      where: { id: user.id },
      data: {
        loginAttempts: 0,
        lockUntil: null,
      },
    });

    // 4. 2FA Check
    if (user.twoFactorEnabled) {
      if (!user.phone) {
        return error("Two-factor authentication is enabled, but no phone number is registered.");
      }

      const otpResult = await createAndSendOtp(user.phone, "LOGIN_2FA", user.id);
      if (!otpResult.success) {
        return error(otpResult.message);
      }

      return success({
        message: "2FA code sent to your registered mobile number.",
        twoFactorRequired: true,
        userId: user.id,
        otpCode: otpResult.code,
      });
    }

    // 5. Normal Login: Issue JWT and Set Cookies
    const accessToken = await signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = await signRefreshToken({ userId: user.id });

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Set Cookies
    await setAuthCookies(accessToken, refreshToken);

    const { password: _, ...userWithoutPassword } = user;

    return success({
      message: "Login successful",
      user: userWithoutPassword,
      token: accessToken,
    });

  } catch (err: any) {
    console.error("Login Error:", err);
    return error("Internal server error during login", 500);
  }
}
