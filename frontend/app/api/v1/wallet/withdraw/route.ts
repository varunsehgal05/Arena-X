// ============================================================
// ARENA X — Secure Withdrawal API Route (POST /wallet/withdraw)
// Secure: Row-level locking inside a Prisma Transaction
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { withdrawSchema } from "@/lib/validators";
import { encrypt } from "@/lib/encryption";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(withdrawSchema, body);
    if (validationResult.error) return validationResult.error;

    const { amount, bankName, accountNumber, ifscCode, accountHolder, upiId } = validationResult.data;

    if (amount <= 0) {
      return error("Amount must be greater than zero.");
    }

    const encryptedAccount = accountNumber ? encrypt(accountNumber) : undefined;
    const encryptedUpi = upiId ? encrypt(upiId) : undefined;

    const result = await prisma.$transaction(async (tx: any) => {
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

      if (Number(wallet.balance) < Number(amount)) {
        throw new Error("Insufficient wallet balance.");
      }

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: { decrement: amount },
          version: { increment: 1 },
        },
      });

      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: auth.user.userId,
          amount,
          bankName,
          accountNumber: encryptedAccount,
          ifscCode,
          accountHolder,
          upiId: encryptedUpi,
          status: "PENDING",
        },
      });

      await tx.transaction.create({
        data: {
          userId: auth.user.userId,
          type: "DEBIT",
          amount,
          description: `Withdrawal request #${withdrawal.id}`,
          reference: withdrawal.id,
          status: "COMPLETED",
        },
      });

      return { withdrawal, balance: updatedWallet.balance };
    });

    await prisma.notification.create({
      data: {
        userId: auth.user.userId,
        type: "payment",
        title: "Withdrawal Request Received",
        message: `Your withdrawal request for ₹${Number(amount).toFixed(2)} has been submitted.`,
      },
    });

    return success({
      message: "Withdrawal request submitted successfully.",
      withdrawal: result.withdrawal,
      newBalance: result.balance,
    });

  } catch (err: any) {
    console.error("Withdrawal Error:", err.message);
    return error(err.message || "Internal server error during withdrawal processing", 400);
  }
}
