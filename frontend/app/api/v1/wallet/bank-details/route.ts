// ============================================================
// ARENA X — User Saved Bank/UPI Details API Route
// Secure: Transparent encryption/decryption of sensitive fields
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { encrypt, decrypt } from "@/lib/encryption";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const latestWithdrawal = await prisma.withdrawal.findFirst({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
    });

    const bankDetails = latestWithdrawal ? {
      bankName: latestWithdrawal.bankName || "",
      accountNumber: latestWithdrawal.accountNumber ? decrypt(latestWithdrawal.accountNumber) : "",
      ifscCode: latestWithdrawal.ifscCode || "",
      accountHolder: latestWithdrawal.accountHolder || "",
      upiId: latestWithdrawal.upiId ? decrypt(latestWithdrawal.upiId) : "",
    } : {
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      accountHolder: "",
      upiId: "",
    };

    return success({ bankDetails });

  } catch (err: any) {
    console.error("Fetch Bank Details Error:", err);
    return error("Internal server error fetching bank details", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { bankName, accountNumber, ifscCode, accountHolder, upiId } = body;

    return success({
      message: "Bank details template saved successfully.",
      bankDetails: {
        bankName,
        accountNumber: accountNumber || "",
        ifscCode,
        accountHolder,
        upiId: upiId || "",
      }
    });

  } catch (err: any) {
    console.error("Save Bank Details Error:", err);
    return error("Internal server error saving bank details", 500);
  }
}
