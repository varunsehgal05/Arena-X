import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const notifications = await prisma.notification.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return success(notifications);
  } catch (err: any) {
    return error(err.message || "Failed to fetch notifications", 500);
  }
}
