import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const month = new Date().toISOString().slice(0, 7);
    const board = await prisma.leaderboard.findMany({
      where: { month },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
            tag: true,
            role: true,
            wins: true,
            losses: true,
          }
        }
      },
      orderBy: { points: "desc" },
      take: 100
    });
    return success(board);
  } catch (err: any) {
    return error(err.message || "Failed to fetch monthly leaderboard", 500);
  }
}
