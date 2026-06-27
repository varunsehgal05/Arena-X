// ============================================================
// ARENA X — Join Tournament API Route (POST /tournaments/[id]/join)
// Secure: Deducts entry fee inside transaction, checks email verification
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { triggerPusherEvent } from "@/lib/pusher";

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const user = await prisma.user.findUnique({
      where: { id: auth.user.userId },
    });

    if (!user) {
      return error("User not found", 404);
    }

    if (!user.isEmailVerified) {
      return error("You must verify your email address on your Profile page before joining a tournament.");
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
      include: {
        teams: true,
      },
    });

    if (!tournament) {
      return error("Tournament not found", 404);
    }

    if (tournament.status !== "OPEN") {
      return error("This tournament is not open for registration.");
    }

    if (tournament.teams.length >= tournament.maxTeams) {
      return error("Tournament is already full.");
    }

    const alreadyJoined = tournament.teams.some((team: any) => team.userId === auth.user.userId);
    if (alreadyJoined) {
      return error("You are already registered for this tournament.");
    }

    const entryFee = tournament.entryFee;

    const joinResult = await prisma.$transaction(async (tx: any) => {
      if (Number(entryFee) > 0) {
        const wallets = await tx.$queryRaw`
          SELECT * FROM wallets 
          WHERE "userId" = ${auth.user.userId} 
          LIMIT 1 
          FOR UPDATE
        `;

        if (wallets.length === 0) {
          throw new Error("Wallet not found.");
        }

        const wallet = wallets[0];

        if (Number(wallet.balance) < Number(entryFee)) {
          throw new Error("Insufficient wallet balance to pay the entry fee.");
        }

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { decrement: entryFee },
            version: { increment: 1 },
          },
        });

        await tx.transaction.create({
          data: {
            userId: auth.user.userId,
            type: "DEBIT",
            amount: entryFee,
            description: `Entry fee for tournament: ${tournament.title}`,
            reference: tournament.id,
            status: "COMPLETED",
          },
        });
      }

      const team = await tx.tournamentTeam.create({
        data: {
          tournamentId: tournament.id,
          userId: auth.user.userId,
          paid: entryFee > 0,
          result: "PENDING",
        },
      });

      return team;
    });

    await prisma.notification.create({
      data: {
        userId: auth.user.userId,
        type: "match_start",
        title: "Registered for Tournament",
        message: `You successfully registered for "${tournament.title}".`,
      },
    });

    // Trigger Pusher event to notify clients of registration update
    await triggerPusherEvent(`tournament-${tournament.id}`, "tournament-updated", {
      userId: auth.user.userId,
      action: "join"
    });

    return success({
      message: "Successfully registered for tournament",
      team: joinResult,
    });

  } catch (err: any) {
    console.error("Join Tournament Error:", err.message);
    return error(err.message || "Internal server error registering for tournament", 400);
  }
}
