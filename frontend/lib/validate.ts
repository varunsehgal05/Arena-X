// ============================================================
// ARENA X — API Request Validation Wrapper
// Secure: Type-safe, pre-parsed, standard error response
// ============================================================

import { z, ZodSchema } from "zod";
import { NextRequest, NextResponse } from "next/server";

export function withValidation<T>(
  schema: ZodSchema<T>,
  handler: (req: NextRequest, body: T, context: any) => Promise<Response>
) {
  return async (req: NextRequest, context: any) => {
    try {
      const body = await req.json().catch(() => ({}));
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.flatten() },
          { status: 400 }
        );
      }
      return handler(req, parsed.data, context);
    } catch (e) {
      return NextResponse.json(
        { success: false, error: "Invalid request body format." },
        { status: 400 }
      );
    }
  };
}
