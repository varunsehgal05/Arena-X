// ============================================================
// ARENA X — API Route Helpers
// Shared utilities for all Next.js API routes
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, type TokenPayload } from "./auth";
import { ZodSchema, ZodError } from "zod";
import { prisma } from "./prisma";

// ─── JSON RESPONSE HELPERS ────────────────────────────────────

export function success(data: any = {}, status = 200) {
  if (Array.isArray(data)) {
    return NextResponse.json({ success: true, data }, { status });
  }
  return NextResponse.json({ success: true, ...data }, { status });
}

export function error(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

// ─── ZOD VALIDATION ───────────────────────────────────────────

export async function validate<T>(schema: ZodSchema<T>, data: unknown): Promise<{ data: T; error?: undefined } | { data?: undefined; error: NextResponse }> {
  try {
    const parsed = schema.parse(data);
    return { data: parsed };
  } catch (err) {
    if (err instanceof ZodError) {
      const messages = err.issues.map((e: any) => e.message).join(", ");
      return { error: NextResponse.json({ success: false, message: messages }, { status: 400 }) };
    }
    return { error: NextResponse.json({ success: false, message: "Validation failed" }, { status: 400 }) };
  }
}

// ─── AUTH MIDDLEWARE ───────────────────────────────────────────

export async function requireAuth(req: NextRequest): Promise<{ user: TokenPayload; error?: undefined } | { user?: undefined; error: NextResponse }> {
  // Check httpOnly cookie first
  const cookieToken = req.cookies.get("access_token")?.value;
  // Fallback to Authorization header (for backward compat / mobile)
  const headerToken = req.headers.get("authorization")?.replace("Bearer ", "");
  
  const token = cookieToken || headerToken;
  
  if (!token) {
    return { error: NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 }) };
  }

  const payload = await verifyAccessToken(token);
  if (!payload) {
    return { error: NextResponse.json({ success: false, message: "Invalid or expired token" }, { status: 401 }) };
  }

  // Check if user is banned
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { banned: true },
  });

  if (user?.banned) {
    return { error: NextResponse.json({ success: false, message: "Your account has been banned" }, { status: 403 }) };
  }

  return { user: payload };
}

// ─── ADMIN MIDDLEWARE ─────────────────────────────────────────

export async function requireAdmin(req: NextRequest): Promise<{ user: TokenPayload; error?: undefined } | { user?: undefined; error: NextResponse }> {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult;

  if (authResult.user.role !== "ADMIN" && authResult.user.role !== "SUB_ADMIN") {
    return { error: NextResponse.json({ success: false, message: "Admin access required" }, { status: 403 }) };
  }

  return { user: authResult.user };
}

// ─── RATE LIMIT (simple in-memory, replace with Redis/Upstash in production) ──

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true; // allowed
  }

  if (entry.count >= maxRequests) {
    return false; // rate limited
  }

  entry.count++;
  return true; // allowed
}

// ─── XSS SANITIZATION ────────────────────────────────────────

export function sanitize(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// ─── GET CLIENT IP ────────────────────────────────────────────

export function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
         req.headers.get("x-real-ip") || 
         "unknown";
}
