// ============================================================
// ARENA X — Admin Payment Approval API Route (POST /admin/payments/[id]/approve)
// Secure: Atomic balance updates inside Prisma transaction + audit logging
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, success, error } from "@/lib/api-helpers";

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const auth = await requireAdmin(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { note } = body;

    const deposit = await prisma.deposit.findUnique({ where: { id: params.id } });
    const withdrawal = await prisma.withdrawal.findUnique({ where: { id: params.id } });

    if (!deposit && !withdrawal) {
      return error("Payment request not found", 404);
    }

    const result = await prisma.$transaction(async (tx: any) => {
      if (deposit) {
        if (deposit.status !== "PENDING") {
          throw new Error("Deposit request is already processed.");
        }

        const updatedDeposit = await tx.deposit.update({
          where: { id: deposit.id },
          data: {
            status: "APPROVED",
            reviewedBy: auth.user.userId,
            reviewedAt: new Date(),
            adminNote: note,
          },
        });

        const wallets = await tx.$queryRaw`
          SELECT * FROM wallets 
          WHERE "userId" = ${deposit.userId} 
          LIMIT 1 
          FOR UPDATE
        `;

        if (wallets.length === 0) {
          throw new Error("User wallet not found.");
        }

        const wallet = wallets[0];

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { increment: deposit.amount },
            version: { increment: 1 },
          },
        });

        await tx.transaction.create({
          data: {
            userId: deposit.userId,
            type: "CREDIT",
            amount: deposit.amount,
            description: `Approved deposit: ${deposit.id}`,
            reference: deposit.id,
            status: "COMPLETED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: auth.user.userId,
            action: "payment.approve_deposit",
            target: "Deposit",
            targetId: deposit.id,
            after: JSON.parse(JSON.stringify(updatedDeposit)),
          },
        });

        return { type: "deposit", record: updatedDeposit };
      } else {
        if (withdrawal!.status !== "PENDING") {
          throw new Error("Withdrawal request is already processed.");
        }

        const updatedWithdrawal = await tx.withdrawal.update({
          where: { id: withdrawal!.id },
          data: {
            status: "APPROVED",
            reviewedBy: auth.user.userId,
            reviewedAt: new Date(),
            adminNote: note,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: auth.user.userId,
            action: "payment.approve_withdrawal",
            target: "Withdrawal",
            targetId: withdrawal!.id,
            after: JSON.parse(JSON.stringify(updatedWithdrawal)),
          },
        });

        return { type: "withdrawal", record: updatedWithdrawal };
      }
    });

    const targetUserId = deposit ? deposit.userId : withdrawal!.userId;
    const amountVal = Number(deposit ? deposit.amount : withdrawal!.amount) || 0;
    const amountFormatted = amountVal.toFixed(2);
    
    await prisma.notification.create({
      data: {
        userId: targetUserId,
        type: "payment",
        title: result.type === "deposit" ? "Deposit Approved" : "Withdrawal Disbursed",
        message: `Your payment request of ₹${amountFormatted} has been approved and processed.`,
      },
    });

    const user = await prisma.user.findUnique({
      where: { id: targetUserId }
    });
    if (user && user.email && result.type === "withdrawal") {
      try {
        const { sendWithdrawalApprovedEmail } = await import("@/lib/email");
        await sendWithdrawalApprovedEmail(user.email, user.name || user.username, amountVal, withdrawal!.id);
      } catch (emailErr) {
        console.error("Failed to send approval email:", emailErr);
      }
    }

    return success({
      message: `${result.type === "deposit" ? "Deposit" : "Withdrawal"} request approved successfully.`,
      record: result.record,
    });

  } catch (err: any) {
    console.error("Approve Payment Error:", err.message);
    return error(err.message || "Internal server error approving payment request", 400);
  }
}
