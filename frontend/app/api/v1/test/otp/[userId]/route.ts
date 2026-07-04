import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { error, success } from "@/lib/api-helpers";
import { getDevLatestOtp } from "@/lib/otp-service";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ userId: string }> }
) {
  const params = await props.params;

  if (process.env.NODE_ENV === "production") {
    return error("This endpoint is disabled in production.", 403);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: params.userId },
      include: {
        otps: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    });

    if (!user) {
      return error("User not found.", 404);
    }

    const latestOtpRecord = user.otps[0];
    if (!latestOtpRecord) {
      return error("No OTP found for this user in database.", 404);
    }

    // Try finding in-memory plain text code using the target
    const target = latestOtpRecord.target;
    const plainTextCode = getDevLatestOtp(target);

    return success({
      userId: user.id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      latestOtp: {
        id: latestOtpRecord.id,
        target: latestOtpRecord.target,
        type: latestOtpRecord.type,
        purpose: latestOtpRecord.purpose,
        used: latestOtpRecord.used,
        expiresAt: latestOtpRecord.expiresAt,
        createdAt: latestOtpRecord.createdAt,
        code: plainTextCode || "Not cached or generated in production mode",
      }
    });

  } catch (err: any) {
    console.error("Dev OTP Route Error:", err);
    return error("Internal server error fetching OTP", 500);
  }
}
