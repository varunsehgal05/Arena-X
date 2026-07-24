import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const clanId = params.id;
    const userId = auth.user.userId;

    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { clanMemberships: true }
    });

    if (!userRecord) return error("User not found", 404);

    if (userRecord.clanMemberships.length > 0) {
      return error("You are already in a clan. Leave it first to join a new one.", 400);
    }

    if (userRecord.clanLeaveCooldown && userRecord.clanLeaveCooldown.getTime() > Date.now()) {
      const remainingHours = Math.ceil((userRecord.clanLeaveCooldown.getTime() - Date.now()) / (1000 * 60 * 60));
      return error(`You are on a clan join cooldown. Please wait ${remainingHours} hours.`, 403);
    }

    const clan = await prisma.clan.findUnique({
      where: { id: clanId },
      include: { _count: { select: { members: true } } }
    });

    if (!clan) return error("Clan not found", 404);
    if (clan.members.length >= clan.maxMembers) {
      return error("Clan is full", 400);
    }

    await prisma.clanMember.create({
      data: { clanId, userId, role: "MEMBER" }
    });

    return success({ joined: true });
  } catch (err: any) {
    return error(err.message || "Failed to join clan", 500);
  }
}
