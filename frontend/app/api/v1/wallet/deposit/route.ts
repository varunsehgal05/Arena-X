// ============================================================
// ARENA X — Deposit API Route (POST /wallet/deposit)
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { depositSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(depositSchema, body);
    if (validationResult.error) return validationResult.error;

    const { amount } = validationResult.data;

    if (amount <= 0) {
      return error("Amount must be greater than zero.");
    }

    const { upiId, screenshot } = body;

    const deposit = await prisma.deposit.create({
      data: {
        userId: auth.user.userId,
        amount,
        upiId,
        screenshot,
        status: "PENDING",
      },
    });

    await prisma.notification.create({
      data: {
        userId: auth.user.userId,
        type: "payment",
        title: "Deposit Request Submitted",
        message: `Your deposit request of ₹${Number(amount).toFixed(2)} is pending approval.`,
      },
    });

    return success({
      message: "Deposit request submitted successfully. Waiting for admin approval.",
      deposit,
    });

  } catch (err: any) {
    console.error("Deposit Submission Error:", err);
    return error("Internal server error submitting deposit request", 500);
  }
}
