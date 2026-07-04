import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { username, password, reason } = body;

    if (!username || !password || !reason) {
      return error("Username, password, and appeal reason are required.", 400);
    }

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() }
    });

    if (!user) {
      return error("Invalid credentials.", 400);
    }

    // Verify user password
    const isPasswordCorrect = await verifyPassword(password, user.password);
    if (!isPasswordCorrect) {
      return error("Invalid credentials.", 400);
    }

    // Verify if user is actually banned
    if (!user.banned) {
      return error("This user account is not banned.", 400);
    }

    // Check if there is already a PENDING appeal for this user
    const existingAppeal = await prisma.banAppeal.findFirst({
      where: {
        userId: user.id,
        status: "PENDING"
      }
    });

    if (existingAppeal) {
      return error("You already have a pending appeal submission.", 400);
    }

    // Create the appeal record
    const appeal = await prisma.banAppeal.create({
      data: {
        userId: user.id,
        reason,
        status: "PENDING"
      }
    });

    return success({
      message: "Your ban appeal has been submitted successfully for admin review.",
      appeal
    }, 201);

  } catch (err: any) {
    console.error("Submit Appeal Error:", err);
    return error("Internal server error submitting appeal", 500);
  }
}
