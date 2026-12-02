import { useSyncExternalStore } from "react";
import { normalize, queryCategories } from "./matching";
import { tasteToParams, topWeights, type Taste } from "./personalize";
import type { Category } from "./retailers";
import { readJSON, subscribeStorage, writeJSON } from "./storage";
import { emitSync } from "./syncBus";
import type { Mode, Tier } from "./types";
import { getLocalWishlist } from "./wishlist";

/**
 * Personalisation v1: kept in this browser and, when signed in, mirrored to
 * the account (see components/AccountProvider). Kept in one module so it can
 * grow into a proper recommendation engine with the same API.
 */

const SEARCHES_KEY = "fffshop:searches";
const CLICKS_KEY = "fffshop:clicks";
const MAX_SEARCHES = 20;
const MAX_CLICKS = 200;

export interface ClickEvent {
  productId: string;
  retailerId: string;
  tier: Tier;
  price: number;
  /** Added with personal picks; older events don't have these. */
  category?: string;
  brand?: string;
  query?: string;
  at: number;
}

/* ── Searches ─────────────────────────────────────────────────────────── */

export function getRecentSearches(): string[] {
  const list = readJSON<unknown>(SEARCHES_KEY, []);
  return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string") : [];
}

/** Most recent first, case-insensitively de-duplicated, capped at 20. */
export function recordSearch(q: string): void {
  const query = q.trim();
  if (!query) return;
  const rest = getRecentSearches().filter((s) => s.toLowerCase() !== query.toLowerCase());
  writeJSON(SEARCHES_KEY, [query, ...rest].slice(0, MAX_SEARCHES));
  emitSync({ type: "profile" });
}

export function clearRecentSearches(): void {
  writeJSON(SEARCHES_KEY, []);
  emitSync({ type: "profile" });
}

/* ── Clicks ───────────────────────────────────────────────────────────── */

export function getClicks(): ClickEvent[] {
  const list = readJSON<unknown>(CLICKS_KEY, []);
  return Array.isArray(list) ? (list as ClickEvent[]) : [];
}

export function recordClick(e: Omit<ClickEvent, "at">): void {
  const event: ClickEvent = { ...e, at: Date.now() };
  writeJSON(CLICKS_KEY, [...getClicks(), event].slice(-MAX_CLICKS));
  emitSync({ type: "profile" });
  console.info("[goshopp] click", event);
}

/** Replace local history with the account's copy (no sync event). */
export function replaceLocalHistory(recentSearches: string[], clicks: ClickEvent[]): void {
  writeJSON(SEARCHES_KEY, recentSearches.slice(0, MAX_SEARCHES));
  writeJSON(CLICKS_KEY, clicks.slice(-MAX_CLICKS));
}

/** Forget searches and clicks, here and (when signed in) on the account. Saved hearts stay. */
export function clearTaste(): void {
  writeJSON(SEARCHES_KEY, []);
  writeJSON(CLICKS_KEY, []);
  emitSync({ type: "profile" });
}

/* ── Taste profile ────────────────────────────────────────────────────── */

export interface TasteProfile {
  clicks: number;
  premiumClicks: number;
  /** premium clicks / total clicks (0 when there are no clicks). */
  premiumAffinity: number;
}

export function tasteProfile(clicks = getClicks()): TasteProfile {
  const premiumClicks = clicks.filter((c) => c.tier === "premium").length;
  return {
    clicks: clicks.length,
    premiumClicks,
    premiumAffinity: clicks.length ? premiumClicks / clicks.length : 0,
  };
}

/**
 * Which tab a new search opens on: after 5+ clicks, > 0.6 premium affinity
 * opens "Something Unique", < 0.3 opens "Budget", anything else "All".
 */
export function defaultMode(profile = tasteProfile()): Mode {
  if (profile.clicks < 5) return "all";
  if (profile.premiumAffinity > 0.6) return "unique";
  if (profile.premiumAffinity < 0.3) return "budget";
  return "all";
}

const SAVED_KEY = "fffshop:saved";

/** Saved products as taste events; the category is inferred from the title. */
function savedAsEvents() {
  return getLocalWishlist().items.map((s) => ({
    tier: s.tier,
    price: s.price,
    brand: s.brand,
    category: [...queryCategories(s.title)][0] as string | undefined,
    at: s.savedAt,
  }));
}

/**
 * Boil local history down to the small `Taste` summary used for picks and
 * ranking. Clicks count 2, saved (hearted) products 3, and both fade with a
 * 30-day half-life;
 * searches count 1 for the newest, fading by 15% per older search.
 */
export function buildTaste(
  searches = getRecentSearches(),
  clicks = getClicks(),
  likes = savedAsEvents(),
  now = Date.now(),
): Taste {
  const cats = new Map<Category, number>();
  const brands = new Map<string, number>();
  const tiers = new Map<Tier, number>();
  const priceSamples = new Map<Category, { price: number; w: number }[]>();
  const add = <K>(m: Map<K, number>, k: K, w: number) => m.set(k, (m.get(k) ?? 0) + w);
  const HALF_LIFE = 30 * 24 * 60 * 60 * 1000;

  searches.forEach((q, i) => {
    for (const c of queryCategories(q)) add(cats, c, Math.pow(0.85, i));
  });

  const events = [...clicks.map((e) => ({ e, w: 2 })), ...likes.map((e) => ({ e, w: 3 }))];
  for (const { e, w: base } of events) {
    const age = Math.max(0, now - (Number(e.at) || now));
    const w = base * Math.pow(0.5, age / HALF_LIFE);
    if (e.tier) add(tiers, e.tier, w);
    if (e.brand) add(brands, normalize(e.brand), w);
    const cat = e.category as Category | undefined;
    if (cat) {
      add(cats, cat, w);
      if (e.price > 0) {
        const list = priceSamples.get(cat) ?? [];
        list.push({ price: e.price, w });
        priceSamples.set(cat, list);
      }
    }
  }

  // Typical price per category: weighted median of what was clicked or liked.
  const prices: Taste["prices"] = {};
  for (const [cat, list] of priceSamples) {
    list.sort((a, b) => a.price - b.price);
    const half = list.reduce((n, s) => n + s.w, 0) / 2;
    let acc = 0;
    for (const s of list) {
      acc += s.w;
      if (acc >= half) {
        prices[cat] = Math.round(s.price);
        break;
      }
    }
  }

  const categories = topWeights(cats, 4);
  // Only send prices for categories we also send.
  for (const k of Object.keys(prices) as Category[]) if (!(k in categories)) delete prices[k];
  return { categories, brands: topWeights(brands, 8), tiers: topWeights(tiers, 3), prices };
}

/* ── React binding ────────────────────────────────────────────────────── */

let lastRaw: string | null = null;
let lastList: string[] = [];
const EMPTY: string[] = [];

/** Recent searches, kept in sync across components and tabs. */
export function useRecentSearches(): string[] {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      let raw: string | null = null;
      try {
        raw = window.localStorage.getItem(SEARCHES_KEY);
      } catch {
        /* blocked */
      }
      if (raw !== lastRaw) {
        lastRaw = raw;
        lastList = getRecentSearches();
      }
      return lastList;
    },
    () => EMPTY,
  );
}

let lastTasteRaw: string | null = null;
let lastTasteQuery = "";

/**
 * The visitor's taste summary as a query string ("c=kettle:1&b=smeg:1…"),
 * or "" when there is none yet. Recomputed only when the underlying history
 * changes, so it is a stable snapshot for useSyncExternalStore.
 */
export function useTasteQuery(): string {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      let raw = "";
      try {
        raw = [SEARCHES_KEY, CLICKS_KEY, SAVED_KEY].map((k) => window.localStorage.getItem(k)).join("\u0000");
      } catch {
        /* blocked */
      }
      if (raw !== lastTasteRaw) {
        lastTasteRaw = raw;
        lastTasteQuery = new URLSearchParams(tasteToParams(buildTaste())).toString();
      }
      return lastTasteQuery;
    },
    () => "",
  );
}
