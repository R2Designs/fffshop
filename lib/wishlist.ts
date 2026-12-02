import { useSyncExternalStore } from "react";
import { readJSON, subscribeStorage, writeJSON } from "./storage";
import type { Product, Tier } from "./types";

/**
 * Saved products ("hearts"), kept in this browser.
 *
 * Each entry is a small snapshot of the product as it was when saved, so the
 * /saved page and shared lists can show it without searching again, and price
 * alerts can compare against `price`. Old installs stored plain id strings;
 * those still load (as id-only entries) and get filled in the next time the
 * product is seen in results.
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
  /** ms since epoch */
  savedAt: number;
}

const KEY = "fffshop:saved";
export const MAX_SAVED = 200;

let lastRaw: string | null | undefined;
let lastItems: SavedProduct[] = [];
let lastIds = new Set<string>();
const EMPTY_ITEMS: SavedProduct[] = [];
const EMPTY_IDS = new Set<string>();

export function toSavedProduct(p: Product, savedAt = Date.now()): SavedProduct {
  return {
    id: p.id,
    title: p.title,
    brand: p.brand,
    price: p.price,
    mrp: p.mrp,
    imageUrl: p.imageUrl,
    productUrl: p.productUrl,
    retailerId: p.retailerId,
    tier: p.tier,
    savedAt,
  };
}

/** Accepts a stored entry (snapshot or legacy id string) and returns a clean item, or null. */
export function parseSavedProduct(x: unknown): SavedProduct | null {
  if (typeof x === "string") {
    return x
      ? {
          id: x,
          title: "",
          price: 0,
          imageUrl: "",
          productUrl: "",
          retailerId: "",
          tier: "everyday",
          savedAt: 0,
        }
      : null;
  }
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return null;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  const tier = o.tier === "premium" || o.tier === "budget" ? o.tier : "everyday";
  return {
    id: o.id,
    title: str(o.title) ?? "",
    brand: str(o.brand),
    price: num(o.price) ?? 0,
    mrp: num(o.mrp),
    imageUrl: str(o.imageUrl) ?? "",
    productUrl: str(o.productUrl) ?? "",
    retailerId: str(o.retailerId) ?? "",
    tier,
    savedAt: num(o.savedAt) ?? 0,
  };
}

/** A legacy id-only entry has no product details yet. */
export function isComplete(item: SavedProduct): boolean {
  return Boolean(item.title && item.productUrl);
}

function snapshot(): SavedProduct[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* blocked */
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    const list = readJSON<unknown>(KEY, []);
    const seen = new Set<string>();
    lastItems = [];
    for (const entry of Array.isArray(list) ? list : []) {
      const item = parseSavedProduct(entry);
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        lastItems.push(item);
      }
    }
    lastIds = seen;
  }
  return lastItems;
}

function idsSnapshot(): Set<string> {
  snapshot();
  return lastIds;
}

function write(items: SavedProduct[]) {
  writeJSON(KEY, items.slice(-MAX_SAVED));
}

/** Save or unsave a product. Returns true when it is now saved. */
export function toggleSaved(p: Product): boolean {
  const items = snapshot();
  if (items.some((i) => i.id === p.id)) {
    write(items.filter((i) => i.id !== p.id));
    return false;
  }
  write([...items, toSavedProduct(p)]);
  return true;
}

export function removeSaved(id: string): void {
  write(snapshot().filter((i) => i.id !== id));
}

/**
 * Fill in legacy id-only entries from products we've just shown. Saved prices
 * are left alone on complete items (they're the price-alert baseline).
 */
export function backfillSaved(products: Product[]): void {
  const items = snapshot();
  if (!items.some((i) => !isComplete(i))) return;
  const byId = new Map(products.map((p) => [p.id, p]));
  let changed = false;
  const next = items.map((i) => {
    const p = !isComplete(i) ? byId.get(i.id) : undefined;
    if (!p) return i;
    changed = true;
    return toSavedProduct(p, i.savedAt || Date.now());
  });
  if (changed) write(next);
}

/** Replace the whole list (used by account sync). */
export function replaceSaved(items: SavedProduct[]): void {
  write(items);
}

/** Ids of saved products, for hearts. */
export function useSaved(): Set<string> {
  return useSyncExternalStore(subscribeStorage, idsSnapshot, () => EMPTY_IDS);
}

/** Saved items, oldest first. */
export function useSavedProducts(): SavedProduct[] {
  return useSyncExternalStore(subscribeStorage, snapshot, () => EMPTY_ITEMS);
}
