import { useSyncExternalStore } from "react";
import { MAX_SAVED, parseSavedProduct, toSavedProduct, type SavedProduct } from "./savedProduct";
import { readJSON, subscribeStorage, writeJSON } from "./storage";
import { emitSync } from "./syncBus";
import type { Product } from "./types";

/**
 * Saved products ("hearts"). Kept in this browser as product snapshots and,
 * when signed in, mirrored to the account (see components/AccountProvider).
 *
 * Storage format: an array of SavedProduct, oldest first. Older versions
 * stored bare product ids; those still load (they count as saved, and are
 * resolved into snapshots by the server on first sign-in).
 */
const KEY = "fffshop:saved";

interface Snapshot {
  items: SavedProduct[];
  legacyIds: string[];
  ids: Set<string>;
}

const EMPTY: Snapshot = { items: [], legacyIds: [], ids: new Set() };
let lastRaw: string | null = null;
let last: Snapshot = EMPTY;

function parse(): Snapshot {
  const list = readJSON<unknown>(KEY, []);
  if (!Array.isArray(list)) return EMPTY;
  const items: SavedProduct[] = [];
  const legacyIds: string[] = [];
  const ids = new Set<string>();
  for (const entry of list) {
    if (typeof entry === "string") {
      if (!ids.has(entry)) legacyIds.push(entry);
      ids.add(entry);
      continue;
    }
    const item = parseSavedProduct(entry);
    if (item && !ids.has(item.id)) {
      items.push(item);
      ids.add(item.id);
    }
  }
  return { items, legacyIds, ids };
}

function snapshot(): Snapshot {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* blocked */
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    last = parse();
  }
  return last;
}

function write(items: SavedProduct[], legacyIds: string[]): void {
  writeJSON(KEY, [...legacyIds, ...items].slice(-MAX_SAVED));
}

/** Current local wishlist (for the account sync). */
export function getLocalWishlist(): { items: SavedProduct[]; legacyIds: string[] } {
  const { items, legacyIds } = snapshot();
  return { items, legacyIds };
}

/** Replace the local wishlist with the account's copy (no sync event). */
export function replaceLocalWishlist(items: SavedProduct[]): void {
  write(
    [...items].sort((a, b) => a.savedAt - b.savedAt),
    [],
  );
}

/** Save or unsave a product. Returns true when it is now saved. */
export function toggleSaved(product: Product): boolean {
  const { items, legacyIds, ids } = snapshot();
  if (ids.has(product.id)) {
    removeSaved(product.id);
    return false;
  }
  const item = toSavedProduct(product);
  write([...items, item], legacyIds);
  emitSync({ type: "wishlist:add", item });
  return true;
}

export function removeSaved(id: string): void {
  const { items, legacyIds, ids } = snapshot();
  if (!ids.has(id)) return;
  write(
    items.filter((i) => i.id !== id),
    legacyIds.filter((x) => x !== id),
  );
  emitSync({ type: "wishlist:remove", id });
}

/** Ids of every saved product (including old id-only entries). */
export function useSaved(): Set<string> {
  return useSyncExternalStore(
    subscribeStorage,
    () => snapshot().ids,
    () => EMPTY.ids,
  );
}

/** Saved product snapshots, newest first. */
export function useSavedProducts(): SavedProduct[] {
  const items = useSyncExternalStore(
    subscribeStorage,
    () => snapshot().items,
    () => EMPTY.items,
  );
  return newestFirst(items);
}

let sortedFor: SavedProduct[] | null = null;
let sorted: SavedProduct[] = [];
function newestFirst(items: SavedProduct[]): SavedProduct[] {
  if (items !== sortedFor) {
    sortedFor = items;
    sorted = [...items].sort((a, b) => b.savedAt - a.savedAt);
  }
  return sorted;
}
