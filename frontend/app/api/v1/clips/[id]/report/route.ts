import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { reason } = body;
    const clipId = params.id;

    if (!reason) {
      return error("Report reason is required", 400);
    }

    const existing = await prisma.clipReport.findUnique({
      where: { clipId_userId: { clipId, userId: auth.user.userId } }
    });

    if (existing) {
      return error("You have already reported this clip", 400);
    }

    await prisma.clipReport.create({
      data: { clipId, userId: auth.user.userId, reason }
    });

    return success({ reported: true });
  } catch (err: any) {
    return error(err.message || "Failed to report clip", 500);
  }
}
