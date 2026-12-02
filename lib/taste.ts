import { useSyncExternalStore } from "react";
import { readJSON, subscribeStorage, writeJSON } from "./storage";
import { emitSync } from "./syncBus";
import type { Mode, Tier } from "./types";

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
  console.info("[fffshop] click", event);
}

/** Replace local history with the account's copy (no sync event). */
export function replaceLocalHistory(recentSearches: string[], clicks: ClickEvent[]): void {
  writeJSON(SEARCHES_KEY, recentSearches.slice(0, MAX_SEARCHES));
  writeJSON(CLICKS_KEY, clicks.slice(-MAX_CLICKS));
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
