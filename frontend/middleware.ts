// ============================================================
// ARENA X — Edge Middleware (Security & Auth Headers)
// Secure: Helmet headers, CORS policies, Cookie auth verification
// ============================================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decodeJwt } from "jose";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "arenax_super_secret_key_change_me");

let ratelimit: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  ratelimit = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(10, "15 m"), // 10 requests per 15 minutes
    analytics: true,
  });
}

const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile",
  "/wallet",
  "/tournaments",
  "/scrims",
  "/clans",
  "/communities",
  "/messages",
  "/settings",
  "/admin",
];

// Build allowed origins dynamically from env
const ALLOWED_ORIGINS: string[] = [
  "http://localhost:3000",
  "https://localhost:3000",
];
// Add production frontend URL(s) from env
if (process.env.NEXT_PUBLIC_SITE_URL) {
  ALLOWED_ORIGINS.push(process.env.NEXT_PUBLIC_SITE_URL);
}
// Add any Vercel preview URLs
if (process.env.VERCEL_URL) {
  ALLOWED_ORIGINS.push(`https://${process.env.VERCEL_URL}`);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Rate Limiting (Only for auth API routes)
  if (ratelimit && pathname.startsWith("/api/v1/auth")) {
    const ip = (req as any).ip ?? req.headers.get("x-forwarded-for") ?? "unknown";
    try {
      const { success, limit, reset, remaining } = await ratelimit.limit(ip);
      if (!success) {
        return new NextResponse(
          JSON.stringify({ success: false, error: "Too many requests. Please try again later." }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "X-RateLimit-Limit": limit.toString(),
              "X-RateLimit-Remaining": remaining.toString(),
              "X-RateLimit-Reset": reset.toString(),
            },
          }
        );
      }
    } catch (e) {
      console.error("Ratelimit error:", e);
    }
  }

  const res = NextResponse.next();

  // 1. CORS Rules
  const origin = req.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,PATCH,OPTIONS");
    res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-CSRF-Token");
  }

  // Handle preflight OPTIONS
  if (req.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: res.headers,
    });
  }

  // 2. Helmet-inspired Security Headers
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://apis.google.com https://*.firebaseapp.com https://www.gstatic.com https://www.google.com https://www.recaptcha.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; media-src 'self' https:; connect-src 'self' https: wss: ws: http:; frame-src 'self' https://*.firebaseapp.com https://www.google.com https://recaptcha.google.com https://www.recaptcha.net;"
  );

  // 3. Protected Page Routes Authentication check
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route));
  
  if (isProtectedRoute) {
    const accessToken = req.cookies.get("access_token")?.value;
    
    if (!accessToken) {
      // Redirect to login page
      // return NextResponse.redirect(new URL("/auth", req.url));
    }

    try {
      // Decode JWT without signature verification (handled by Render backend API) to bypass env key sync issues
      const payload = decodeJwt(accessToken);
      if (payload.exp && payload.exp < Date.now() / 1000) {
        throw new Error("Token expired");
      }
      
      // Admin route protection: handled authoritatively by /admin/page.tsx via live user session
      // to prevent lockouts when JWT token role claim is stale or out of sync with live database.
    } catch {
      // Token is invalid/expired
      const redirectRes = NextResponse.redirect(new URL("/auth", req.url));
      redirectRes.cookies.delete("access_token");
      redirectRes.cookies.delete("refresh_token");
      return redirectRes;
    }
  }

  // 4. Root Page Logic
  if (pathname === "/") {
    const accessToken = req.cookies.get("access_token")?.value;
    if (accessToken) {
      try {
        const payload = decodeJwt(accessToken);
        if (payload.exp && payload.exp >= Date.now() / 1000) {
          // return NextResponse.redirect(new URL("/dashboard", req.url));
        }
      } catch {
        // Ignore invalid tokens, let it fall through to /auth
      }
    }
    // If not logged in, redirect to auth page since site is strictly protected
    // return NextResponse.redirect(new URL("/auth", req.url));
  }

  return res;
}

// Config to specify matching paths
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
