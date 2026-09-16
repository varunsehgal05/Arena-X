import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { containsAdultContent } from "@/lib/content-filter";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { content, recipientId, clanId, groupId, channel } = body;

    if (!content) {
      return error("Message content is required", 400);
    }

    // 1. Check for Profanity / 18+ Keywords
    // Exception: Allow adult language in DMs/Groups and for Admin/Owner/Creator
    const isPrivateScope = !!recipientId || !!groupId;
    const isExemptRole = auth.user.role && ["ADMIN", "SUB_ADMIN", "OWNER", "CREATOR"].includes(auth.user.role.toUpperCase());

    if (!isPrivateScope && !isExemptRole && containsAdultContent(content)) {
      // Automatic Strike System
      await prisma.user.update({
        where: { id: auth.user.userId },
        data: { warnings: { increment: 1 } }
      });

      await prisma.chatViolation.create({
        data: {
          userId: auth.user.userId,
          messageContent: `Chat Message Blocked: ${content}`,
          type: "PROFANITY",
          warningNumber: 1
        }
      });

      // Notify Admins
      const admins = await prisma.user.findMany({
        where: { role: { in: ["ADMIN", "SUB_ADMIN", "OWNER"] } }
      });

      const notifications = admins.map(admin => ({
        userId: admin.id,
        type: "violation_alert",
        title: "Content Violation Detected",
        message: `User ${auth.user.username} triggered 18+ filter in chat.`,
      }));

      if (notifications.length > 0) {
        await prisma.notification.createMany({ data: notifications });
      }

      return error("Your message contains restricted words. You have received a warning strike.", 403);
    }

    // 2. Chat Logic (simplified logic for direct messages / channels)
    // Find or create chat record if it's a DM
    let chatId = null;
    if (recipientId) {
      let chat = await prisma.chat.findFirst({
        where: {
          OR: [
            { user1Id: auth.user.userId, user2Id: recipientId },
            { user1Id: recipientId, user2Id: auth.user.userId }
          ]
        }
      });

      if (!chat) {
        chat = await prisma.chat.create({
          data: {
            user1Id: auth.user.userId,
            user2Id: recipientId
          }
        });
      }
      chatId = chat.id;
    }

    const message = await prisma.message.create({
      data: {
        senderId: auth.user.userId,
        recipientId: recipientId || null,
        chatId,
        channel: channel || (recipientId ? "DM" : "GLOBAL"),
        content,
        clanId: clanId || null,
        groupId: groupId || null
      }
    });

    return success(message);
  } catch (err: any) {
    return error(err.message || "Failed to send message", 500);
  }
}
