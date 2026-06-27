// ============================================================
// ARENA X — Current User Profile API Route (GET/PATCH /me)
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { updateProfileSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const user = await prisma.user.findUnique({
      where: { id: auth.user.userId },
      include: {
        wallet: true,
        gameProfiles: true,
      },
    });

    if (!user) {
      return error("User not found", 404);
    }

    const { password: _, ...userWithoutPassword } = user;

    return success({ user: userWithoutPassword });
  } catch (err: any) {
    console.error("Get /me Error:", err);
    return error("Internal server error fetching profile", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(updateProfileSchema, body);
    if (validationResult.error) return validationResult.error;

    const updates = validationResult.data;

    const updatedUser = await prisma.user.update({
      where: { id: auth.user.userId },
      data: updates,
    });

    const { password: _, ...userWithoutPassword } = updatedUser;

    return success({
      message: "Profile updated successfully",
      user: userWithoutPassword,
    });

  } catch (err: any) {
    console.error("Patch /me Error:", err);
    return error("Internal server error updating profile", 500);
  }
}
