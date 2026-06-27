import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { connectMongoDB } from "@/lib/mongoose";

// 1. Cron function: Incomplete registration cleanup (runs hourly)
const incompleteSignupCleanup = inngest.createFunction(
  { id: "incomplete-signup-cleanup" },
  { cron: "0 * * * *" }, // runs hourly
  async ({ step }) => {
    const deleted = await step.run("delete-inactive-signups", async () => {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const result = await prisma.user.deleteMany({
        where: {
          registrationStatus: { not: "COMPLETE" },
          createdAt: { lt: oneDayAgo }
        }
      });
      return { deletedCount: result.count };
    });

    return { message: `Cleaned up ${deleted.deletedCount} incomplete signups.` };
  }
);

// 2. Cron function: Withdrawal escalation and auto-refund (runs hourly)
const withdrawalEscalation = inngest.createFunction(
  { id: "withdrawal-escalation" },
  { cron: "0 * * * *" }, // runs hourly
  async ({ step }) => {
    const results = await step.run("process-withdrawals", async () => {
      const pendingWithdrawals = await prisma.withdrawal.findMany({
        where: {
          status: "PENDING"
        }
      });

      let escalatedCount = 0;
      let refundedCount = 0;
      const now = Date.now();
      const threeDaysAgo = now - 3 * 24 * 60 * 60 * 1000;
      const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

      for (const withdrawal of pendingWithdrawals) {
        const createdTime = withdrawal.createdAt.getTime();
        
        if (createdTime < sevenDaysAgo) {
          // Auto-refund older than 7 days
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
          // Escalate older than 72 hours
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

      return { escalatedCount, refundedCount };
    });

    return {
      message: `Escalated ${results.escalatedCount} withdrawals, auto-refunded ${results.refundedCount} withdrawals.`
    };
  }
);

// 3. Cron function: MongoDB orphan messages cleanup (runs hourly)
const mongoOrphanMessageCleanup = inngest.createFunction(
  { id: "mongo-orphan-message-cleanup" },
  { cron: "0 * * * *" }, // runs hourly
  async ({ step }) => {
    const result = await step.run("cleanup-mongodb-messages", async () => {
      // 1. Establish MongoDB Connection
      const conn = await connectMongoDB();
      const messagesCollection = conn.connection.collection("messages");

      // 2. Fetch distinct sender IDs from MongoDB messages
      const senders: string[] = await messagesCollection.distinct("senderId");

      if (senders.length === 0) {
        return { deletedMessages: 0 };
      }

      // 3. Find existing users in PostgreSQL
      const existingUsers = await prisma.user.findMany({
        where: { id: { in: senders } },
        select: { id: true }
      });

      const existingUserIds = new Set(existingUsers.map((u) => u.id));
      const orphanSenderIds = senders.filter((id) => !existingUserIds.has(id));

      if (orphanSenderIds.length === 0) {
        return { deletedMessages: 0 };
      }

      // 4. Delete messages from orphan senders
      const deleteResult = await messagesCollection.deleteMany({
        senderId: { $in: orphanSenderIds }
      });

      return { deletedMessages: deleteResult.deletedCount };
    });

    return { message: `Cleaned up ${result.deletedMessages} orphan messages from MongoDB.` };
  }
);

// Serve the Inngest API endpoint
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    incompleteSignupCleanup,
    withdrawalEscalation,
    mongoOrphanMessageCleanup
  ],
});
