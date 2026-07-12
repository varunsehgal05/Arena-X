// ============================================================
// ARENA X — User Registration API Route
// Secure: Compulsory mobile OTP check, unique check, wallet creation
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signAccessToken, signRefreshToken, setAuthCookies, generateTag, hashToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { validate, success, error } from "@/lib/api-helpers";
import { verifyOtpCode } from "@/lib/otp-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    
    // Validate request body
    const validationResult = await validate(registerSchema, body);
    if (validationResult.error) return validationResult.error;

    const { name, username, email, phone, password, mobileCode } = validationResult.data;

    // 1. Enforce Compulsory Phone OTP
    if (!mobileCode) {
      return error("Mobile verification code is compulsory for registration.");
    }

    // 2. Validate unique username, email, phone
    const phoneVariants = phone ? [phone, `+91${phone}`, phone.replace(/^\+91/, ""), `+${phone.replace(/\D/g, "")}`, phone.replace(/\D/g, "")].filter(Boolean) : [];
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username.toLowerCase() },
          ...phoneVariants.map(p => ({ phone: p })),
          ...(email ? [{ email: email.toLowerCase() }] : []),
        ],
      },
    });

    if (existingUser) {
      if (existingUser.username === username.toLowerCase()) {
        return error("Username is already taken.");
      }
      if (existingUser.phone && phoneVariants.includes(existingUser.phone)) {
        return error("Phone number is already registered.");
      }
      if (email && existingUser.email === email.toLowerCase()) {
        return error("Email address is already registered.");
      }
    }

    // 3. Verify OTP
    const otpVerification = await verifyOtpCode(phone, "REGISTER_PHONE", mobileCode);
    if (!otpVerification.success) {
      return error(otpVerification.message);
    }

    // 4. Hash password with 12 rounds
    const hashedPassword = await hashPassword(password);

    // 5. Create user and wallet inside a Prisma transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          username: username.toLowerCase(),
          email: email?.toLowerCase(),
          phone,
          password: hashedPassword,
          tag: generateTag(),
          isPhoneVerified: true,
        },
      });

      await tx.wallet.create({
        data: {
          userId: user.id,
          balance: 0,
        },
      });

      return user;
    });

    if (newUser.email) {
      try {
        const { sendWelcomeEmail } = await import("@/lib/email");
        await sendWelcomeEmail(newUser.email, newUser.name || newUser.username);
      } catch (emailErr) {
        console.error("Failed to send welcome email:", emailErr);
      }
    }

    // 6. Sign JWT and Set Cookies
    const accessToken = await signAccessToken({ userId: newUser.id, role: newUser.role });
    const refreshToken = await signRefreshToken({ userId: newUser.id });

    // Store refresh token hash in DB
    await prisma.refreshToken.create({
      data: {
        userId: newUser.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Set Cookies
    await setAuthCookies(accessToken, refreshToken);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = newUser;

    return success({
      message: "Registration successful",
      user: userWithoutPassword,
      token: accessToken, // for fallback header authentication
    }, 201);

  } catch (err: any) {
    console.error("Registration Error:", err);
    return error("Internal server error during registration", 500);
  }
}
