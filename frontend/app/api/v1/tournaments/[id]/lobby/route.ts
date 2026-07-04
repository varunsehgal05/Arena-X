import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, success, error } from "@/lib/api-helpers";
import { encrypt, decrypt } from "@/lib/encryption";
import { SignJWT, jwtVerify } from "jose";

const LOBBY_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "lobby_super_secret_key_change_me");

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
    });

    if (!tournament) {
      return error("Tournament not found", 404);
    }

    // Check if the user is the host or an admin
    const isHost = tournament.hostId === auth.user.userId;
    const isAdmin = auth.user.role === "ADMIN" || auth.user.role === "SUB_ADMIN";

    if (!isHost && !isAdmin) {
      return error("Only the host or an administrator can update lobby details.", 403);
    }

    const body = await req.json().catch(() => ({}));
    const { roomId, roomPassword } = body;

    if (!roomId) {
      return error("Room ID is required.", 400);
    }

    // Encrypt credentials before storing
    const encryptedRoomId = encrypt(roomId);
    const encryptedPassword = roomPassword ? encrypt(roomPassword) : null;

    await prisma.tournament.update({
      where: { id: params.id },
      data: {
        roomId: encryptedRoomId,
        roomPassword: encryptedPassword,
        roomSentAt: new Date(),
      },
    });

    // Create a secure signed JWT link for lobby access (expires in 10 minutes)
    const token = await new SignJWT({ tournamentId: params.id, purpose: "lobby_access" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("10m")
      .sign(LOBBY_SECRET);

    const accessLink = `/api/v1/tournaments/${params.id}/lobby?token=${token}`;

    return success({
      message: "Lobby details updated successfully.",
      accessLink,
      token,
    });

  } catch (err: any) {
    console.error("Set Lobby Error:", err);
    return error("Internal server error updating lobby details", 500);
  }
}

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return error("Access token is required.", 401);
    }

    // Verify token
    let payload;
    try {
      const { payload: jwtPayload } = await jwtVerify(token, LOBBY_SECRET);
      payload = jwtPayload;
    } catch (verifyErr) {
      return error("Invalid or expired lobby access token.", 401);
    }

    if (payload.tournamentId !== params.id || payload.purpose !== "lobby_access") {
      return error("Invalid token purpose or mismatched tournament.", 401);
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
      select: { roomId: true, roomPassword: true, title: true }
    });

    if (!tournament || !tournament.roomId) {
      return error("Lobby details are not set yet or tournament not found.", 404);
    }

    // Decrypt credentials
    const decryptedRoomId = decrypt(tournament.roomId);
    const decryptedPassword = tournament.roomPassword ? decrypt(tournament.roomPassword) : null;

    // Log the lobby details request for audit purposes
    console.log(`[LOBBY ACCESS] Tournament ${params.id} ("${tournament.title}") room details fetched using valid token.`);

    return success({
      roomId: decryptedRoomId,
      roomPassword: decryptedPassword,
    });

  } catch (err: any) {
    console.error("Get Lobby Error:", err);
    return error("Internal server error fetching lobby details", 500);
  }
}
