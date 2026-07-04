// ============================================================
// ARENA X — Admin Payment Rejection API Route (POST /admin/payments/[id]/reject)
// Secure: Atomically refunds withdrawal debits on rejection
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
            status: "REJECTED",
            reviewedBy: auth.user.userId,
            reviewedAt: new Date(),
            adminNote: note,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: auth.user.userId,
            action: "payment.reject_deposit",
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
            status: "REJECTED",
            reviewedBy: auth.user.userId,
            reviewedAt: new Date(),
            adminNote: note,
          },
        });

        const wallets = await tx.$queryRaw`
          SELECT * FROM wallets 
          WHERE "userId" = ${withdrawal!.userId} 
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
            balance: { increment: withdrawal!.amount },
            version: { increment: 1 },
          },
        });

        await tx.transaction.create({
          data: {
            userId: withdrawal!.userId,
            type: "CREDIT",
            amount: withdrawal!.amount,
            description: `Refunded rejected withdrawal: ${withdrawal!.id}`,
            reference: withdrawal!.id,
            status: "COMPLETED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: auth.user.userId,
            action: "payment.reject_withdrawal",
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
        title: result.type === "deposit" ? "Deposit Rejected" : "Withdrawal Rejected",
        message: `Your payment request of ₹${amountFormatted} has been rejected. Note: ${note || "No details provided"}`,
      },
    });

    const user = await prisma.user.findUnique({
      where: { id: targetUserId }
    });
    if (user && user.email && result.type === "withdrawal") {
      try {
        const { sendWithdrawalRejectedEmail } = await import("@/lib/email");
        await sendWithdrawalRejectedEmail(user.email, user.name || user.username, amountVal, note || "Rejected by administrator", withdrawal!.id);
      } catch (emailErr) {
        console.error("Failed to send rejection email:", emailErr);
      }
    }

    return success({
      message: `${result.type === "deposit" ? "Deposit" : "Withdrawal"} request rejected successfully.`,
      record: result.record,
    });

  } catch (err: any) {
    console.error("Reject Payment Error:", err.message);
    return error(err.message || "Internal server error rejecting payment request", 400);
  }
}
