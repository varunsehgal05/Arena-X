// ============================================================
// ARENA X — User Logout API Route
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearAuthCookies, hashToken } from "@/lib/auth";
import { success } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get("refresh_token")?.value;

    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await prisma.refreshToken.deleteMany({
        where: { tokenHash },
      }).catch(() => {});
    }

    await clearAuthCookies();

    return success({ message: "Logged out successfully" });
  } catch (err: any) {
    console.error("Logout Error:", err);
    return success({ message: "Logged out with errors" });
  }
}
