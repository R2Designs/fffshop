import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isDbConfigured } from "../db";
import { pgShareStore } from "./pgStore";
import { memoryShareStore, type ShareStore } from "./store";

/**
 * The active share store: Postgres when DATABASE_URL is set, otherwise an
 * in-memory store in development. Production without a database has no store,
 * and the share API answers 503.
 */
export function getShareStore(): ShareStore | null {
  if (isDbConfigured()) return pgShareStore();
  if (process.env.NODE_ENV !== "production") return memoryShareStore();
  return null;
}

export function newEditToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenMatches(token: string | null | undefined, hash: string): boolean {
  if (!token || !hash) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
