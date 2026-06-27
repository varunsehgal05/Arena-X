// ============================================================
// ARENA X — Lightweight Platform Stats API
// Secure: Unprotected/Public endpoint for landing & dashboard tickers
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    // 1. Get real database online count
    const dbOnlineCount = await prisma.user.count({
      where: {
        status: { not: "OFFLINE" },
      },
    });

    // Add a base offset to make the community look active (e.g. 142 + actual DB users)
    const onlineCount = 142 + dbOnlineCount;

    // 2. Count active tournaments
    const activeTournaments = await prisma.tournament.count({
      where: {
        status: "LIVE",
      },
    });

    // 3. Count matches today (mocked base + completed matches since midnight)
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);

    const dbMatchesToday = await prisma.match.count({
      where: {
        createdAt: { gte: midnight },
      },
    });

    const matchesToday = 28 + dbMatchesToday;

    return NextResponse.json({
      success: true,
      onlineCount,
      activeTournaments,
      matchesToday,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Stats API Error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error fetching stats" },
      { status: 500 }
    );
  }
}
