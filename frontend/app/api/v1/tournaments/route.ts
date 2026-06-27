// ============================================================
// ARENA X — Tournaments API Route (GET /tournaments, POST /tournaments)
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { createTournamentSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const status = url.searchParams.get("status");
    const game = url.searchParams.get("game");
    const featured = url.searchParams.get("featured");

    const query: any = {};
    if (status) query.status = status;
    if (game) query.game = game;
    if (featured === "true") query.featured = true;

    const tournaments = await prisma.tournament.findMany({
      where: query,
      include: {
        host: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
          },
        },
        _count: {
          select: { teams: true },
        },
      },
      orderBy: { startsAt: "asc" },
    });

    const adaptedTournaments = tournaments.map((t: any) => ({
      ...t,
      registeredTeams: t._count.teams,
    }));

    return success(adaptedTournaments);
  } catch (err: any) {
    console.error("List Tournaments Error:", err);
    return error("Internal server error listing tournaments", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    if (auth.user.role !== "ADMIN" && auth.user.role !== "SUB_ADMIN" && auth.user.role !== "HOST") {
      return error("You are not authorized to create tournaments.", 403);
    }

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(createTournamentSchema, body);
    if (validationResult.error) return validationResult.error;

    const tournamentData = validationResult.data;

    const tournament = await prisma.tournament.create({
      data: {
        ...tournamentData,
        startsAt: new Date(tournamentData.startsAt),
        hostId: auth.user.userId,
      },
    });

    return success({
      message: "Tournament created successfully",
      tournament,
    }, 201);

  } catch (err: any) {
    console.error("Create Tournament Error:", err);
    return error("Internal server error creating tournament", 500);
  }
}
