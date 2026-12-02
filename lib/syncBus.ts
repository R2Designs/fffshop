import type { SavedProduct } from "./savedProduct";

/**
 * In-tab change feed for the account sync. Local stores (wishlist, taste,
 * pincode) announce user-made changes here; components/AccountProvider pushes
 * them to the server while someone is signed in. Changes applied *from* the
 * server don't go through here, so nothing echoes back.
 */
export type SyncEvent =
  | { type: "wishlist:add"; item: SavedProduct }
  | { type: "wishlist:remove"; id: string }
  | { type: "profile" };

const listeners = new Set<(e: SyncEvent) => void>();

export function emitSync(e: SyncEvent): void {
  for (const l of listeners) l(e);
}

export function onSync(listener: (e: SyncEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
