import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const chats = await prisma.chat.findMany({
      where: {
        OR: [
          { user1Id: auth.user.userId },
          { user2Id: auth.user.userId },
        ],
      },
      include: {
        user1: {
          select: { id: true, name: true, username: true, avatar: true },
        },
        user2: {
          select: { id: true, name: true, username: true, avatar: true },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const channels = chats.map((c: any) => {
      const partner = c.user1Id === auth.user.userId ? c.user2 : c.user1;
      return {
        id: c.id,
        partnerId: partner.id,
        name: partner.name || partner.username,
        avatar: partner.avatar,
        lastMessage: c.messages[0]?.content || "",
        updatedAt: c.updatedAt,
      };
    });

    return success(channels);
  } catch (err: any) {
    return error(err.message || "Failed to fetch chat channels", 500);
  }
}
