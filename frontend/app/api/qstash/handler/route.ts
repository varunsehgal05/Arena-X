import { NextResponse, NextRequest } from "next/server";
import { Receiver } from "@upstash/qstash";
import { prisma } from "@/lib/prisma";
import { connectMongoDB } from "@/lib/mongoose";

const qstashReceiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY || "",
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || "",
});

export async function POST(req: NextRequest) {
  // 1. Verify QStash Signature (if keys are configured)
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && process.env.QSTASH_CURRENT_SIGNING_KEY) {
    const signature = req.headers.get("upstash-signature") || "";
    const bodyText = await req.clone().text();
    const isValid = await qstashReceiver.verify({
      signature,
      body: bodyText,
    }).catch(() => false);

    if (!isValid) {
      return NextResponse.json({ success: false, message: "Unauthorized signature" }, { status: 401 });
    }
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { action } = payload;

    if (!action) {
      return NextResponse.json({ success: false, message: "Action parameter is required" }, { status: 400 });
    }

    console.log(`🚀 Executing QStash Task: ${action}`);

    // Action 1: incomplete-signup-cleanup
    if (action === "incomplete-signup-cleanup") {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const result = await prisma.user.deleteMany({
        where: {
          registrationStatus: { not: "COMPLETE" },
          createdAt: { lt: oneDayAgo }
        }
      });
      return NextResponse.json({ success: true, message: `Cleaned up ${result.count} incomplete signups.` });
    }

    // Action 2: withdrawal-escalation
    if (action === "withdrawal-escalation") {
      const pendingWithdrawals = await prisma.withdrawal.findMany({
        where: { status: "PENDING" }
      });

      let escalatedCount = 0;
      let refundedCount = 0;
      const now = Date.now();
      const threeDaysAgo = now - 3 * 24 * 60 * 60 * 1000;
      const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

      for (const withdrawal of pendingWithdrawals) {
        const createdTime = withdrawal.createdAt.getTime();
        
        if (createdTime < sevenDaysAgo) {
          await prisma.$transaction(async (tx) => {
            await tx.withdrawal.update({
              where: { id: withdrawal.id },
              data: {
                status: "REJECTED",
                adminNote: "System auto-refund: withdrawal request expired (older than 7 days)."
              }
            });

            const wallet = await tx.wallet.findUnique({
              where: { userId: withdrawal.userId }
            });

            if (wallet) {
              await tx.wallet.update({
                where: { id: wallet.id },
                data: {
                  balance: { increment: withdrawal.amount },
                  version: { increment: 1 }
                }
              });

              await tx.transaction.create({
                data: {
                  userId: withdrawal.userId,
                  type: "CREDIT",
                  amount: withdrawal.amount,
                  description: `Auto-refund for expired withdrawal request ID: ${withdrawal.id}`,
                  status: "COMPLETED"
                }
              });
            }
          });
          refundedCount++;
        } else if (createdTime < threeDaysAgo) {
          const existingAlert = await prisma.notification.findFirst({
            where: {
              userId: withdrawal.userId,
              type: "reports",
              title: "Withdrawal Under Review Escalation"
            }
          });

          if (!existingAlert) {
            await prisma.notification.create({
              data: {
                userId: withdrawal.userId,
                type: "reports",
                title: "Withdrawal Under Review Escalation",
                message: `Your withdrawal request of ₹${withdrawal.amount} is taking longer than expected. It has been escalated to admin review.`
              }
            });
            escalatedCount++;
          }
        }
      }
      return NextResponse.json({
        success: true,
        message: `Escalated ${escalatedCount} withdrawals, auto-refunded ${refundedCount} withdrawals.`
      });
    }

    // Action 3: mongo-orphan-message-cleanup
    if (action === "mongo-orphan-message-cleanup") {
      const conn = await connectMongoDB();
      const messagesCollection = conn.connection.collection("messages");
      const senders: string[] = await messagesCollection.distinct("senderId");

      if (senders.length === 0) {
        return NextResponse.json({ success: true, message: "No messages to cleanup." });
      }

      const existingUsers = await prisma.user.findMany({
        where: { id: { in: senders } },
        select: { id: true }
      });

      const existingUserIds = new Set(existingUsers.map((u) => u.id));
      const orphanSenderIds = senders.filter((id) => !existingUserIds.has(id));

      if (orphanSenderIds.length === 0) {
        return NextResponse.json({ success: true, message: "No orphan messages to cleanup." });
      }

      const deleteResult = await messagesCollection.deleteMany({
        senderId: { $in: orphanSenderIds }
      });

      return NextResponse.json({
        success: true,
        message: `Cleaned up ${deleteResult.deletedCount} orphan messages from MongoDB.`
      });
    }

    return NextResponse.json({ success: false, message: `Unknown action: ${action}` }, { status: 400 });

  } catch (err: any) {
    console.error("QStash Execution Error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
