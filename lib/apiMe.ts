import "server-only";
import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./auth-server";

export const noStore = { "Cache-Control": "private, no-store" };

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

/** The signed-in user, or a 401 response to return as-is. */
export async function requireUser(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  return user ?? json({ error: "Not signed in" }, 401);
}

const MAX_BODY = 256 * 1024;

/** Parse a JSON body of at most 256 KB; null when missing, too big or invalid. */
export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return null;
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
