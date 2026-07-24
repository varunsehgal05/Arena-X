import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const clanId = params.id;
    const userId = auth.user.userId;

    const member = await prisma.clanMember.findUnique({
      where: { clanId_userId: { clanId, userId } }
    });

    if (!member) {
      return error("You are not a member of this clan", 400);
    }

    if (member.role === "LEADER") {
      // Check if they are the only member
      const memberCount = await prisma.clanMember.count({ where: { clanId } });
      if (memberCount > 1) {
        return error("You must transfer leadership before leaving, or disband the clan.", 400);
      } else {
        // Disband clan if they are the only member
        await prisma.clan.delete({ where: { id: clanId } });
      }
    } else {
      await prisma.clanMember.delete({
        where: { clanId_userId: { clanId, userId } }
      });
    }

    // Set 24-hour cooldown lock
    const lockUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: userId },
      data: {
        clanLeaveCooldown: lockUntil,
        teamsLeft: { increment: 1 },
        role: "PLAYER" // reset role if they were Clan Leader/Moderator
      }
    });

    return success({ left: true, cooldownUntil: lockUntil });
  } catch (err: any) {
    return error(err.message || "Failed to leave clan", 500);
  }
}
