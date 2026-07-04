import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, success, error } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { action, notes } = body; // action: "APPROVE" | "REJECT"

    if (action !== "APPROVE" && action !== "REJECT") {
      return error("Action must be either APPROVE or REJECT.", 400);
    }

    const appeal = await prisma.banAppeal.findUnique({
      where: { id: params.id },
    });

    if (!appeal) {
      return error("Ban appeal not found.", 404);
    }

    if (appeal.status !== "PENDING") {
      return error("This appeal has already been resolved.", 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedAppeal = await tx.banAppeal.update({
        where: { id: appeal.id },
        data: {
          status: action === "APPROVE" ? "APPROVED" : "REJECTED",
          adminNotes: notes || "",
          reviewedBy: auth.user.userId,
        },
      });

      if (action === "APPROVE") {
        // Reinstate user
        await tx.user.update({
          where: { id: appeal.userId },
          data: {
            banned: false,
            bannedReason: null,
            warnings: 0,
          },
        });

        // Delete violation logs so warning count starts fresh
        await tx.chatViolation.deleteMany({
          where: { userId: appeal.userId }
        });
      }

      return updatedAppeal;
    });

    // Notify user via in-app notification
    await prisma.notification.create({
      data: {
        userId: appeal.userId,
        type: "system",
        title: action === "APPROVE" ? "Ban Appeal Approved" : "Ban Appeal Rejected",
        message: action === "APPROVE" 
          ? "Congratulations! Your appeal was approved and your account has been reinstated." 
          : `Your appeal has been rejected. Admin notes: ${notes || "No details provided."}`,
      },
    });

    return success({
      message: `Appeal successfully ${action === "APPROVE" ? "approved and user reinstated" : "rejected"}.`,
      appeal: result,
    });

  } catch (err: any) {
    console.error("Process Appeal Error:", err);
    return error("Internal server error processing appeal", 500);
  }
}
