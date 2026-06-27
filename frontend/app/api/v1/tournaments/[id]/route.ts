// ============================================================
// ARENA X — Tournament Details API Route (GET /tournaments/[id])
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
          },
        },
        teams: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                avatar: true,
                tag: true,
              },
            },
          },
        },
        matches: true,
      },
    });

    if (!tournament) {
      return error("Tournament not found", 404);
    }

    const adaptedTournament = {
      ...tournament,
      registeredTeams: tournament.teams.length,
    };

    return success(adaptedTournament);

  } catch (err: any) {
    console.error("Fetch Tournament Details Error:", err);
    return error("Internal server error fetching tournament details", 500);
  }
}
