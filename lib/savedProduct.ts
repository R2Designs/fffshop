import type { ClickEvent } from "./taste";
import type { Product, Tier } from "./types";

/**
 * A saved ("hearted") product: a snapshot of the listing at the moment it was
 * saved. Shared by the browser wishlist, the server's wishlist_items rows,
 * shareable lists and price-drop alerts (`price` is the baseline).
 */
export interface SavedProduct {
  id: string;
  title: string;
  brand?: string;
  price: number;
  mrp?: number;
  imageUrl: string;
  productUrl: string;
  retailerId: string;
  tier: Tier;
  /** Epoch ms. */
  savedAt: number;
}

export const MAX_SAVED = 200;
export const MAX_SEARCHES = 20;
export const MAX_CLICKS = 200;

export function toSavedProduct(p: Product, savedAt = Date.now()): SavedProduct {
  return {
    id: p.id,
    title: p.title,
    ...(p.brand ? { brand: p.brand } : {}),
    price: p.price,
    ...(p.mrp ? { mrp: p.mrp } : {}),
    imageUrl: p.imageUrl,
    productUrl: p.productUrl,
    retailerId: p.retailerId,
    tier: p.tier,
    savedAt,
  };
}

/** Indian pincodes are 6 digits and never start with 0. */
export function isValidPincode(v: string): boolean {
  return /^[1-9][0-9]{5}$/.test(v);
}

/* ── Validation (for localStorage contents and request bodies) ─────────── */

const TIERS: Tier[] = ["premium", "everyday", "budget"];
const str = (v: unknown, max = 2000): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export function parseSavedProduct(v: unknown): SavedProduct | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!str(o.id, 300) || !str(o.title, 500) || !num(o.price) || !str(o.imageUrl) || !str(o.productUrl))
    return null;
  if (!str(o.retailerId, 100) || !TIERS.includes(o.tier as Tier)) return null;
  return {
    id: o.id,
    title: o.title,
    ...(str(o.brand, 200) ? { brand: o.brand } : {}),
    price: o.price,
    ...(num(o.mrp) && o.mrp > 0 ? { mrp: o.mrp } : {}),
    imageUrl: o.imageUrl,
    productUrl: o.productUrl,
    retailerId: o.retailerId,
    tier: o.tier as Tier,
    savedAt: num(o.savedAt) ? o.savedAt : Date.now(),
  };
}

export function parseSearches(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((s): s is string => str(s, 200)).slice(0, MAX_SEARCHES);
}

export function parseClicks(v: unknown): ClickEvent[] {
  if (!Array.isArray(v)) return [];
  const out: ClickEvent[] = [];
  for (const c of v) {
    if (!c || typeof c !== "object") continue;
    const o = c as Record<string, unknown>;
    if (!str(o.productId, 300) || !str(o.retailerId, 100) || !TIERS.includes(o.tier as Tier)) continue;
    if (!num(o.price) || !num(o.at)) continue;
    out.push({
      productId: o.productId,
      retailerId: o.retailerId,
      tier: o.tier as Tier,
      price: o.price,
      ...(str(o.category, 100) ? { category: o.category } : {}),
      ...(str(o.brand, 200) ? { brand: o.brand } : {}),
      ...(str(o.query, 200) ? { query: o.query } : {}),
      at: o.at,
    });
  }
  return out.slice(-MAX_CLICKS);
}

/** Everything a signed-in user syncs. Same shape on the client and the server. */
export interface UserData {
  wishlist: SavedProduct[];
  pincode: string | null;
  recentSearches: string[];
  clicks: ClickEvent[];
}
