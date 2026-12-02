import { CATEGORY_BAR } from "./categories";
import { normalize } from "./matching";
import type { Category } from "./retailers";
import type { Product, Tier } from "./types";

/**
 * Personalisation, shared by client and server.
 *
 * The browser keeps the raw history (searches, clicks, likes) in localStorage
 * and boils it down to a small `Taste` summary: favourite categories, brands,
 * price tier and a typical price per category. Only that summary travels with
 * a request (as query params); nothing is stored server-side. Everything here
 * is pure so it can run on either side.
 */

export interface Taste {
  /** category → 0..1 (strongest = 1). */
  categories: Partial<Record<Category, number>>;
  /** normalised brand → 0..1. */
  brands: Partial<Record<string, number>>;
  /** tier → 0..1 (strongest = 1). */
  tiers: Partial<Record<Tier, number>>;
  /** category → typical price (₹) the person clicks or saves. */
  prices: Partial<Record<Category, number>>;
}

export const EMPTY_TASTE: Taste = { categories: {}, brands: {}, tiers: {}, prices: {} };

const CATEGORIES = new Set<string>(CATEGORY_BAR.map((c) => c.id));
const TIERS: Tier[] = ["premium", "everyday", "budget"];
const MAX_CATEGORIES = 4;
const MAX_BRANDS = 8;

export function isEmptyTaste(t: Taste): boolean {
  return [t.categories, t.brands, t.tiers].every((o) => Object.keys(o).length === 0);
}

/** Scale weights so the largest is 1, keep the top `n`, round to 2 decimals. */
export function topWeights<K extends string>(w: Map<K, number>, n: number): Partial<Record<K, number>> {
  const entries = [...w.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const max = entries[0]?.[1] ?? 0;
  const out: Partial<Record<K, number>> = {};
  for (const [k, v] of entries.slice(0, n)) {
    const r = Math.round((v / max) * 100) / 100;
    if (r >= 0.05) out[k] = r;
  }
  return out;
}

/* ── Wire format ──────────────────────────────────────────────────────────
 * c=kettle:1,perfume:0.4  b=smeg:1,alessi:0.5  t=premium:1,everyday:0.3
 * p=kettle:2500
 */

const pairs = (o: Record<string, number | undefined>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}:${v}`)
    .join(",");

/** Taste → URLSearchParams entries (empty object when there is no taste). */
export function tasteToParams(t: Taste): Record<string, string> {
  if (isEmptyTaste(t)) return {};
  const out: Record<string, string> = {};
  const c = pairs(t.categories);
  const b = pairs(t.brands);
  const tr = pairs(t.tiers);
  const p = pairs(t.prices);
  if (c) out.c = c;
  if (b) out.b = b;
  if (tr) out.t = tr;
  if (p) out.p = p;
  return out;
}

function parsePairs(raw: string | null, max: number, accept: (k: string) => boolean, hi = 1) {
  const out: Record<string, number> = {};
  if (!raw) return out;
  for (const part of raw.slice(0, 600).split(",").slice(0, max)) {
    const i = part.lastIndexOf(":");
    if (i <= 0) continue;
    const k = part.slice(0, i).trim();
    const v = Number(part.slice(i + 1));
    if (!accept(k) || !Number.isFinite(v) || v <= 0) continue;
    out[k] = Math.min(hi, v);
  }
  return out;
}

/** Parse and validate taste params from an untrusted request. */
export function tasteFromParams(sp: URLSearchParams): Taste {
  return {
    categories: parsePairs(sp.get("c"), MAX_CATEGORIES, (k) => CATEGORIES.has(k)),
    brands: parsePairs(sp.get("b"), MAX_BRANDS, (k) => k.length <= 40 && normalize(k) === k),
    tiers: parsePairs(sp.get("t"), 3, (k) => (TIERS as string[]).includes(k)),
    prices: parsePairs(sp.get("p"), MAX_CATEGORIES, (k) => CATEGORIES.has(k), 10_000_000),
  };
}

/* ── Scoring ──────────────────────────────────────────────────────────── */

/** 1 at the typical price, about 0.5 at 1.8× or 0.55× of it, about 0.1 at 3.5×. */
export function priceFit(price: number, target: number | undefined): number | undefined {
  if (!target || price <= 0) return undefined;
  const d = Math.log(price / target);
  return Math.exp(-(d * d) / (2 * 0.5 * 0.5));
}

export interface Affinity {
  category: number;
  brand: number;
  tier: number;
  price: number | undefined;
}

export function affinity(p: Product, t: Taste): Affinity {
  const cat = p.category as Category | undefined;
  return {
    category: (cat && t.categories[cat]) || 0,
    brand: (p.brand && t.brands[normalize(p.brand)]) || 0,
    tier: t.tiers[p.tier] ?? 0,
    price: priceFit(p.price, cat ? t.prices[cat] : undefined),
  };
}

/**
 * How well a product fits this person *within* a result list the query has
 * already narrowed to a category: brand, tier and price only. 0..~1.7.
 */
export function personalScore(p: Product, t: Taste): number {
  const a = affinity(p, t);
  return 0.8 * a.brand + 0.3 * a.tier + 0.6 * (a.price ?? 0);
}

/** Store quality on its own: curation plus rating, 0..1. */
function quality(p: Product): number {
  const rating = p.rating ? Math.min(1, Math.max(0, (p.rating - 3.5) / 1.5)) : 0.4;
  return 0.6 * (p.curatedScore ?? 0.4) + 0.4 * rating;
}

export interface Pick {
  product: Product;
  /** Short reason shown on the card, e.g. "You like Smeg"; "" when there's no specific one. */
  reason: string;
}

function reasonFor(p: Product, a: Affinity): string {
  if (a.brand >= 0.5 && p.brand) return `You like ${p.brand}`;
  if (a.price !== undefined && a.price >= 0.8) return "In your price range";
  return "";
}

/**
 * Pick `limit` products for this person from a candidate pool, greedily:
 * each step takes the best-scoring product, then later picks from the same
 * category or brand are marked down so the shelf stays varied.
 */
export function pickForYou(pool: Product[], t: Taste, limit: number): Pick[] {
  const scored = pool.map((p) => {
    const a = affinity(p, t);
    const base = 1.2 * a.category + 0.8 * a.brand + 0.4 * a.tier + 0.6 * (a.price ?? 0.4) + 0.5 * quality(p);
    return { p, a, base };
  });

  const out: Pick[] = [];
  const perCategory = new Map<string, number>();
  const perBrand = new Map<string, number>();
  const used = new Set<string>();
  while (out.length < limit) {
    let best: (typeof scored)[number] | undefined;
    let bestScore = -Infinity;
    for (const s of scored) {
      if (used.has(s.p.id)) continue;
      const brand = normalize(s.p.brand ?? "");
      const sameCat = perCategory.get(s.p.category ?? "") ?? 0;
      const sameBrand = brand ? (perBrand.get(brand) ?? 0) : 0;
      const score = s.base - 0.12 * sameCat - 0.7 * sameBrand;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
    if (!best) break;
    used.add(best.p.id);
    perCategory.set(best.p.category ?? "", (perCategory.get(best.p.category ?? "") ?? 0) + 1);
    const brand = normalize(best.p.brand ?? "");
    if (brand) perBrand.set(brand, (perBrand.get(brand) ?? 0) + 1);
    out.push({ product: best.p, reason: reasonFor(best.p, best.a) });
  }
  return out;
}

/** The search query that fetches a category's candidates. */
export function categoryQuery(cat: Category): string {
  return CATEGORY_BAR.find((c) => c.id === cat)?.query ?? cat;
}
