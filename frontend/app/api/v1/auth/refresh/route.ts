// ============================================================
// ARENA X — Token Refresh API Route (Refresh Token Rotation)
// Secure: Rotates refresh token on every call, invalidates old token
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRefreshToken, signAccessToken, signRefreshToken, setAuthCookies, hashToken, clearAuthCookies } from "@/lib/auth";
import { success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const oldRefreshToken = req.cookies.get("refresh_token")?.value;
    
    if (!oldRefreshToken) {
      return error("Refresh token not found", 401);
    }

    const payload = await verifyRefreshToken(oldRefreshToken);
    if (!payload) {
      await clearAuthCookies();
      return error("Invalid or expired refresh token", 401);
    }

    const oldTokenHash = hashToken(oldRefreshToken);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash: oldTokenHash },
    });

    if (!storedToken) {
      await prisma.refreshToken.deleteMany({
        where: { userId: payload.userId },
      });
      await clearAuthCookies();
      return error("Token reuse detected. All sessions revoked.", 401);
    }

    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      await clearAuthCookies();
      return error("Refresh token has expired", 401);
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.banned) {
      await clearAuthCookies();
      return error("User not found or banned", 401);
    }

    const newAccessToken = await signAccessToken({ userId: user.id, role: user.role });
    const newRefreshToken = await signRefreshToken({ userId: user.id });
    const newTokenHash = hashToken(newRefreshToken);

    await prisma.$transaction([
      prisma.refreshToken.delete({ where: { id: storedToken.id } }),
      prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: newTokenHash,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      }),
    ]);

    await setAuthCookies(newAccessToken, newRefreshToken);

    return success({
      message: "Tokens refreshed successfully",
      token: newAccessToken,
    });

  } catch (err: any) {
    console.error("Token Refresh Error:", err);
    return error("Internal server error during token refresh", 500);
  }
}
