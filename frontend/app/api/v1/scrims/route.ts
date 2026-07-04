import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const scrims = await prisma.scrim.findMany({
      orderBy: { createdAt: "desc" },
    });
    return success(scrims);
  } catch (err: any) {
    return error(err.message || "Failed to fetch scrims", 500);
  }
}
