import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { containsAdultContent } from "@/lib/content-filter";

export async function GET(req: NextRequest) {
  try {
    const clips = await prisma.clip.findMany({
      include: {
        author: {
          select: { id: true, name: true, username: true, avatar: true }
        },
        reactions: true
      },
      orderBy: { createdAt: "desc" }
    });
    return success(clips);
  } catch (err: any) {
    return error(err.message || "Failed to fetch clips", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { title, description, videoUrl } = body;

    if (!title || !videoUrl) {
      return error("Title and video URL are required", 400);
    }

    // 1. Check for Profanity / 18+ Keywords
    if (containsAdultContent(title) || containsAdultContent(description || "")) {
      // Automatic Strike System
      await prisma.user.update({
        where: { id: auth.user.userId },
        data: { warnings: { increment: 1 } }
      });

      await prisma.chatViolation.create({
        data: {
          userId: auth.user.userId,
          messageContent: `Clip Creation Attempt: ${title} / ${description}`,
          type: "ADULT_KEYWORD",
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
        message: `User ${auth.user.username} triggered 18+ filter during clip creation.`,
      }));

      if (notifications.length > 0) {
        await prisma.notification.createMany({ data: notifications });
      }

      return error("Your clip title or description contains restricted 18+ words. You have received a warning strike.", 403);
    }

    const newClip = await prisma.clip.create({
      data: {
        title,
        description: description || "",
        videoUrl,
        authorId: auth.user.userId
      }
    });

    return success(newClip);
  } catch (err: any) {
    return error(err.message || "Failed to create clip", 500);
  }
}
