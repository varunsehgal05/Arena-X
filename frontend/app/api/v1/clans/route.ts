import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { containsAdultContent } from "@/lib/content-filter";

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

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json();
    const { name, tag, description, region } = body;

    if (!name || !tag) {
      return error("Name and tag are required", 400);
    }

    // 1. Check for Profanity / 18+ Keywords
    if (containsAdultContent(name) || containsAdultContent(tag) || containsAdultContent(description || "")) {
      // Automatic Strike System
      await prisma.user.update({
        where: { id: auth.user.userId },
        data: { warnings: { increment: 1 } }
      });

      await prisma.chatViolation.create({
        data: {
          userId: auth.user.userId,
          messageContent: `Clan Creation Attempt: ${name} / ${tag} / ${description}`,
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
        message: `User ${auth.user.username} triggered 18+ filter during clan creation.`,
      }));

      if (notifications.length > 0) {
        await prisma.notification.createMany({ data: notifications });
      }

      return error("Your clan name/tag contains restricted words. You have received a warning strike.", 403);
    }

    // 2. Check Clan Leave Cooldown
    const userRecord = await prisma.user.findUnique({
      where: { id: auth.user.userId }
    });

    if (userRecord?.clanLeaveCooldown && userRecord.clanLeaveCooldown.getTime() > Date.now()) {
      const remainingHours = Math.ceil((userRecord.clanLeaveCooldown.getTime() - Date.now()) / (1000 * 60 * 60));
      return error(`You cannot join or create a clan for another ${remainingHours} hours due to a recent clan departure.`, 403);
    }

    // 3. Create Clan
    const newClan = await prisma.clan.create({
      data: {
        name,
        tag,
        description: description || "",
        region: region || "IN",
        members: {
          create: {
            userId: auth.user.userId,
            role: "LEADER"
          }
        }
      }
    });

    // Update user role to CLAN_LEADER if they were just a player
    if (userRecord && userRecord.role === "PLAYER") {
      await prisma.user.update({
        where: { id: auth.user.userId },
        data: { role: "CLAN_LEADER" }
      });
    }

    return success(newClan);
  } catch (err: any) {
    if (err.code === 'P2002') {
      return error("Clan name or tag already exists", 400);
    }
    return error(err.message || "Failed to create clan", 500);
  }
}
