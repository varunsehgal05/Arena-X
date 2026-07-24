import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const clipId = params.id;

    const existing = await prisma.clipReaction.findUnique({
      where: { clipId_userId: { clipId, userId: auth.user.userId } }
    });

    if (existing) {
      if (existing.type === "dislike") {
        await prisma.clipReaction.delete({ where: { id: existing.id } });
        return success({ disliked: false });
      } else {
        await prisma.clipReaction.update({
          where: { id: existing.id },
          data: { type: "dislike" }
        });
        return success({ disliked: true });
      }
    } else {
      await prisma.clipReaction.create({
        data: { clipId, userId: auth.user.userId, type: "dislike" }
      });
      return success({ disliked: true });
    }
  } catch (err: any) {
    return error(err.message || "Failed to dislike clip", 500);
  }
}
