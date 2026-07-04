import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const tournamentTeams = await prisma.tournamentTeam.findMany({
      where: { userId: auth.user.userId },
      include: {
        tournament: true,
      },
    });

    const matches = tournamentTeams.map((team: any) => ({
      type: "tournament",
      id: team.tournament.id,
      title: team.tournament.title,
      game: team.tournament.game || "CODM",
      result: team.result === "WIN" ? "win" : "loss",
      playedAt: team.tournament.endsAt || team.tournament.startsAt || team.tournament.createdAt,
    }));

    return success(matches);
  } catch (err: any) {
    return error(err.message || "Failed to fetch match history", 500);
  }
}
