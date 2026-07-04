import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const clans = await prisma.clan.findMany({
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatar: true,
              }
            }
          }
        }
      },
      orderBy: { points: "desc" }
    });
    return success(clans);
  } catch (err: any) {
    return error(err.message || "Failed to fetch clans", 500);
  }
}
