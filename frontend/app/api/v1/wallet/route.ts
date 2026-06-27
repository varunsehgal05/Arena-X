// ============================================================
// ARENA X — Wallet Summary API Route (GET /wallet)
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const wallet = await prisma.wallet.findUnique({
      where: { userId: auth.user.userId },
    });

    if (!wallet) {
      return error("Wallet not found", 404);
    }

    const transactions = await prisma.transaction.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const deposits = await prisma.deposit.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const withdrawals = await prisma.withdrawal.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return success({
      balance: wallet.balance,
      transactions,
      deposits,
      withdrawals,
    });

  } catch (err: any) {
    console.error("Wallet Summary Fetch Error:", err);
    return error("Internal server error fetching wallet details", 500);
  }
}
