import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed one-click unsubscribe tokens for alert emails, so the link works
 * without signing in. Scope "*" stops every alert for that user.
 */
function secret(): string {
  const s = process.env.ALERTS_SIGNING_SECRET ?? process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("Set ALERTS_SIGNING_SECRET (or BETTER_AUTH_SECRET) to sign unsubscribe links");
  return s;
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");

export function signUnsubscribe(userId: string, productId: string | "*"): string {
  const payload = b64(JSON.stringify([userId, productId]));
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUnsubscribe(token: string): { userId: string; productId: string | "*" } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const [userId, productId] = JSON.parse(Buffer.from(payload, "base64url").toString()) as unknown[];
    if (typeof userId !== "string" || typeof productId !== "string") return null;
    return { userId, productId };
  } catch {
    return null;
  }
}
