import { isAllowedImageUrl } from "../imageHosts";
import { getRetailer, isRetailerUrl } from "../retailers";
import type { SavedProduct } from "../wishlist";

/** A published, read-only snapshot of someone's saved products. */
export interface SharedWishlist {
  id: string;
  title: string;
  /** First name or nickname the owner chose to show; optional. */
  ownerName?: string;
  /** Set when an account owns the share (Google login). */
  userId?: string;
  items: SavedProduct[];
  createdAt: number;
  updatedAt: number;
}

export interface ShareInput {
  title: string;
  ownerName?: string;
  items: SavedProduct[];
}

export const SHARE_LIMITS = { items: 200, title: 60, ownerName: 40, text: 200 } as const;

/** Server-side parse of one item; lib/wishlist.ts is client-only (it uses React hooks). */
function parseItem(x: unknown): SavedProduct | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  const id = str(o.id);
  if (!id) return null;
  return {
    id,
    title: str(o.title),
    brand: str(o.brand) || undefined,
    price: num(o.price) ?? 0,
    mrp: num(o.mrp),
    imageUrl: str(o.imageUrl),
    productUrl: str(o.productUrl),
    retailerId: str(o.retailerId),
    tier: o.tier === "premium" || o.tier === "budget" ? o.tier : "everyday",
    savedAt: num(o.savedAt) ?? 0,
  };
}

const clip = (s: string, n: number) =>
  s
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, n);

/**
 * Validate a share request body. Only products that link to a known retailer
 * (and show an allowed image) are kept, so a share page can't be used to point
 * people at arbitrary sites. Returns an error string when nothing usable is left.
 */
export function parseShareInput(body: unknown): ShareInput | string {
  if (!body || typeof body !== "object") return "Invalid request.";
  const o = body as Record<string, unknown>;
  const title = clip(typeof o.title === "string" ? o.title : "", SHARE_LIMITS.title) || "My fffshop wishlist";
  const ownerName =
    typeof o.ownerName === "string" ? clip(o.ownerName, SHARE_LIMITS.ownerName) || undefined : undefined;
  if (!Array.isArray(o.items)) return "Invalid request.";

  const seen = new Set<string>();
  const items: SavedProduct[] = [];
  for (const raw of o.items.slice(0, SHARE_LIMITS.items * 2)) {
    const p = parseItem(raw);
    if (!p || seen.has(p.id) || !p.title || !(p.price > 0)) continue;
    if (!isRetailerUrl(p.productUrl) || !getRetailer(p.retailerId)) continue;
    if (p.imageUrl && !isAllowedImageUrl(p.imageUrl)) p.imageUrl = "";
    seen.add(p.id);
    items.push({
      ...p,
      id: clip(p.id, SHARE_LIMITS.text),
      title: clip(p.title, SHARE_LIMITS.text),
      brand: p.brand ? clip(p.brand, SHARE_LIMITS.text) : undefined,
      mrp: p.mrp && p.mrp > p.price ? p.mrp : undefined,
    });
    if (items.length >= SHARE_LIMITS.items) break;
  }
  if (items.length === 0) return "There’s nothing in this list we can share yet.";
  return { title, ownerName, items };
}

/** 10-char base62 id: short enough to paste, ~59 bits so it can't be guessed. */
export function newShareId(): string {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => alphabet[b % 62]).join("");
}

export function isShareId(id: string): boolean {
  return /^[0-9A-Za-z]{10}$/.test(id);
}
