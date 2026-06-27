// ============================================================
// ARENA X — Match Result submission API Route (POST /tournaments/[id]/matches/[matchId]/result)
// Secure: Dual upload results matching logic + dispute creation
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { triggerPusherEvent } from "@/lib/pusher";

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string; matchId: string }> }
) {
  const params = await props.params;
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { claimedWinnerId, screenshot } = body;

    if (!claimedWinnerId) {
      return error("Claimed winner ID is required.");
    }

    const match = await prisma.match.findUnique({
      where: { id: params.matchId },
    });

    if (!match) {
      return error("Match not found", 404);
    }

    const isTeam1 = match.team1Id === auth.user.userId;
    const isTeam2 = match.team2Id === auth.user.userId;

    if (!isTeam1 && !isTeam2) {
      return error("You are not a participant in this match.", 403);
    }

    const result = await prisma.$transaction(async (tx: any) => {
      if (isTeam1) {
        const updatedMatch = await tx.match.update({
          where: { id: match.id },
          data: {
            scoreTeam1: claimedWinnerId === match.team1Id ? 1 : 0,
            screenshotTeam1: screenshot,
          },
        });

        if (updatedMatch.screenshotTeam2) {
          return verifyMatchResult(tx, updatedMatch);
        }
        return { match: updatedMatch, verified: false, message: "Result submitted. Waiting for opponent upload." };
      } else {
        const updatedMatch = await tx.match.update({
          where: { id: match.id },
          data: {
            scoreTeam2: claimedWinnerId === match.team2Id ? 1 : 0,
            screenshotTeam2: screenshot,
          },
        });

        if (updatedMatch.screenshotTeam1) {
          return verifyMatchResult(tx, updatedMatch);
        }
        return { match: updatedMatch, verified: false, message: "Result submitted. Waiting for opponent upload." };
      }
    });

    // Trigger Pusher event to notify clients of bracket/match updates
    await triggerPusherEvent(`tournament-${params.id}`, "bracket-updated", {
      matchId: result.match.id,
      verified: result.verified
    });

    return success({
      message: result.message,
      match: result.match,
      verified: result.verified,
    });

  } catch (err: any) {
    console.error("Submit Match Result Error:", err);
    return error("Internal server error submitting match result", 500);
  }
}

async function verifyMatchResult(tx: any, match: any) {
  const team1ClaimsWinner = match.scoreTeam1 === 1 ? match.team1Id : match.team2Id;
  const team2ClaimsWinner = match.scoreTeam2 === 1 ? match.team2Id : match.team1Id;

  if (team1ClaimsWinner === team2ClaimsWinner && team1ClaimsWinner !== null) {
    const updated = await tx.match.update({
      where: { id: match.id },
      data: {
        winnerId: team1ClaimsWinner,
        verified: true,
      },
    });

    await tx.notification.createMany({
      data: [
        {
          userId: match.team1Id,
          type: "match_start",
          title: "Match Verified",
          message: `Match result verified. Winner: Team ${team1ClaimsWinner === match.team1Id ? "1" : "2"}`,
        },
        {
          userId: match.team2Id,
          type: "match_start",
          title: "Match Verified",
          message: `Match result verified. Winner: Team ${team2ClaimsWinner === match.team1Id ? "1" : "2"}`,
        },
      ],
    });

    return { match: updated, verified: true, message: "Match result verified and winner confirmed!" };
  } else {
    const updated = await tx.match.update({
      where: { id: match.id },
      data: {
        verified: false,
        disputeReason: `Opposing claims: Team 1 claims ${team1ClaimsWinner} won, Team 2 claims ${team2ClaimsWinner} won.`,
      },
    });

    await tx.notification.createMany({
      data: [
        {
          userId: match.team1Id,
          type: "reports",
          title: "Match Result Disputed",
          message: "Opposing claims detected. This match is now under admin review.",
        },
        {
          userId: match.team2Id,
          type: "reports",
          title: "Match Result Disputed",
          message: "Opposing claims detected. This match is now under admin review.",
        },
      ],
    });

    await tx.report.create({
      data: {
        reporterId: match.team1Id,
        reportedId: match.team2Id,
        type: "FAKE_RESULT",
        description: `Match dispute in tournament ${match.tournamentId}. Match ID: ${match.id}. Both teams claimed victory.`,
        tournamentRef: match.tournamentId,
        status: "PENDING",
      },
    });

    return { match: updated, verified: false, message: "Opposing claims detected. Dispute report submitted for admin review." };
  }
}
