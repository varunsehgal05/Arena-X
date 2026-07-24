import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const clanId = params.id;
    const body = await req.json();
    const { name, players } = body; // players is string[] of user IDs

    if (!name || !players || !Array.isArray(players)) {
      return error("Lineup name and players array are required", 400);
    }
    
    if (players.length > 3) {
      return error("Lineups can only have a maximum of 3 players.", 400);
    }

    // Verify user is leader or vice-leader of this clan
    const member = await prisma.clanMember.findUnique({
      where: { clanId_userId: { clanId, userId: auth.user.userId } }
    });

    if (!member || (member.role !== "LEADER" && member.role !== "VICE_LEADER")) {
      return error("Only the clan leader or vice-leader can modify lineups", 403);
    }

    // Verify all players are in the clan
    const validPlayersCount = await prisma.clanMember.count({
      where: {
        clanId,
        userId: { in: players }
      }
    });

    if (validPlayersCount !== players.length) {
      return error("All players in the lineup must be members of the clan", 400);
    }

    // Upsert lineup
    // Since we don't pass lineupId to POST directly based on API schema (it's createOrUpdate),
    // let's try finding a lineup by name for this clan
    let lineup = await prisma.clanLineup.findFirst({
      where: { clanId, name }
    });

    if (lineup) {
      lineup = await prisma.clanLineup.update({
        where: { id: lineup.id },
        data: {
          players: {
            set: players.map(id => ({ id }))
          }
        }
      });
    } else {
      lineup = await prisma.clanLineup.create({
        data: {
          clanId,
          name,
          players: {
            connect: players.map(id => ({ id }))
          }
        }
      });
    }

    return success(lineup);
  } catch (err: any) {
    return error(err.message || "Failed to create/update lineup", 500);
  }
}
