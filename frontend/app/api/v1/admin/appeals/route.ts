import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || undefined; // e.g., PENDING, APPROVED, REJECTED

    const appeals = await prisma.banAppeal.findMany({
      where: status ? { status } : {},
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            email: true,
            phone: true,
            bannedReason: true,
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return success({ appeals });
  } catch (err: any) {
    console.error("List Appeals Error:", err);
    return error("Internal server error listing appeals", 500);
  }
}
