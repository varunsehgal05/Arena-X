// ============================================================
// ARENA X — Leave Tournament API Route (POST /tournaments/[id]/leave)
// Secure: Atomic refund inside database transaction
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

    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
      include: {
        teams: {
          where: { userId: auth.user.userId },
        },
      },
    });

    if (!tournament) {
      return error("Tournament not found", 404);
    }

    if (tournament.status !== "OPEN") {
      return error("Cannot leave tournament once it has started or closed.");
    }

    if (tournament.teams.length === 0) {
      return error("You are not registered for this tournament.");
    }

    const registeredTeam = tournament.teams[0];
    const entryFee = tournament.entryFee;

    await prisma.$transaction(async (tx: any) => {
      await tx.tournamentTeam.delete({
        where: { id: registeredTeam.id },
      });

      if (registeredTeam.paid && entryFee > 0) {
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

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { increment: entryFee },
            version: { increment: 1 },
          },
        });

        await tx.transaction.create({
          data: {
            userId: auth.user.userId,
            type: "CREDIT",
            amount: entryFee,
            description: `Refund for leaving tournament: ${tournament.title}`,
            reference: tournament.id,
            status: "COMPLETED",
          },
        });
      }
    });

    await prisma.notification.create({
      data: {
        userId: auth.user.userId,
        type: "match_start",
        title: "Withdrew from Tournament",
        message: `You successfully left and received your refund for "${tournament.title}".`,
      },
    });

    // Trigger Pusher event to notify clients of registration update
    await triggerPusherEvent(`tournament-${tournament.id}`, "tournament-updated", {
      userId: auth.user.userId,
      action: "leave"
    });

    return success({
      message: "Successfully withdrew from tournament and refunded entry fee (if applicable).",
    });

  } catch (err: any) {
    console.error("Leave Tournament Error:", err.message);
    return error(err.message || "Internal server error withdrawing from tournament", 400);
  }
}
