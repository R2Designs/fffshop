import { singleton } from "../cache";
import type { WatchState } from "./rules";

/** Product details kept with a saved item, enough to render an alert email. */
export interface WatchedProduct {
  id: string;
  title: string;
  imageUrl: string;
  productUrl: string;
  retailerId: string;
}

/** One shopper's price alert on one saved product. */
export interface Watch extends WatchState {
  userId: string;
  email: string;
  userName?: string | null;
  product: WatchedProduct;
}

export interface WatchSettings {
  targetPrice?: number | null;
  minDropPct?: number | null;
}

export interface PriceSnapshot {
  productId: string;
  price: number;
  mrp?: number | null;
  checkedAt: Date;
}

/**
 * Where watches and price history live. The Postgres implementation sits next
 * to the accounts schema; the in-memory one is for local development and tests.
 */
export interface AlertStore {
  /** Every enabled watch whose product is still in the user's wishlist. */
  listActiveWatches(): Promise<Watch[]>;
  recordSnapshots(snapshots: PriceSnapshot[]): Promise<void>;
  markNotified(userId: string, productId: string, price: number, at: Date): Promise<void>;
  rearm(userId: string, productId: string): Promise<void>;

  getUserWatches(userId: string): Promise<Array<{ productId: string } & WatchSettings>>;
  /** Whether the product is in the user's wishlist (alerts need a saved item). */
  isSaved(userId: string, productId: string): Promise<boolean>;
  setWatch(userId: string, productId: string, settings: WatchSettings): Promise<void>;
  removeWatch(userId: string, productId: string): Promise<void>;
  /** productId "*" removes all of the user's watches (email unsubscribe). */
  unsubscribe(userId: string, productId: string | "*"): Promise<void>;
}

interface MemWatch extends WatchSettings {
  userId: string;
  productId: string;
  lastNotifiedPrice: number | null;
}

/**
 * In-memory store for development and tests. `saved` stands in for the
 * accounts wishlist (user → product with its price when saved) and `users`
 * for the users table. Nothing survives a restart.
 */
export class MemoryAlertStore implements AlertStore {
  users = new Map<string, { email: string; name?: string }>();
  saved = new Map<string, Map<string, WatchedProduct & { price: number }>>();
  watches = new Map<string, MemWatch>();
  snapshots: PriceSnapshot[] = [];

  private key = (u: string, p: string) => `${u}\u0000${p}`;

  async listActiveWatches(): Promise<Watch[]> {
    const out: Watch[] = [];
    for (const w of this.watches.values()) {
      const user = this.users.get(w.userId);
      const item = this.saved.get(w.userId)?.get(w.productId);
      if (!user || !item) continue;
      const { price, ...product } = item;
      out.push({
        userId: w.userId,
        email: user.email,
        userName: user.name,
        product,
        baselinePrice: price,
        targetPrice: w.targetPrice,
        minDropPct: w.minDropPct,
        lastNotifiedPrice: w.lastNotifiedPrice,
      });
    }
    return out;
  }
  async recordSnapshots(s: PriceSnapshot[]) {
    this.snapshots.push(...s);
  }
  async markNotified(userId: string, productId: string, price: number) {
    const w = this.watches.get(this.key(userId, productId));
    if (w) w.lastNotifiedPrice = price;
  }
  async rearm(userId: string, productId: string) {
    const w = this.watches.get(this.key(userId, productId));
    if (w) w.lastNotifiedPrice = null;
  }
  async getUserWatches(userId: string) {
    return [...this.watches.values()]
      .filter((w) => w.userId === userId)
      .map(({ productId, targetPrice, minDropPct }) => ({ productId, targetPrice, minDropPct }));
  }
  async isSaved(userId: string, productId: string) {
    return Boolean(this.saved.get(userId)?.has(productId));
  }
  async setWatch(userId: string, productId: string, settings: WatchSettings) {
    const k = this.key(userId, productId);
    this.watches.set(k, {
      userId,
      productId,
      targetPrice: settings.targetPrice ?? null,
      minDropPct: settings.minDropPct ?? null,
      lastNotifiedPrice: this.watches.get(k)?.lastNotifiedPrice ?? null,
    });
  }
  async removeWatch(userId: string, productId: string) {
    this.watches.delete(this.key(userId, productId));
  }
  async unsubscribe(userId: string, productId: string | "*") {
    if (productId !== "*") return this.removeWatch(userId, productId);
    for (const [k, w] of this.watches) if (w.userId === userId) this.watches.delete(k);
  }
}

/** One memory store per process (survives dev hot reloads). */
export const memoryStore = () => singleton("priceAlertMemoryStore", () => new MemoryAlertStore());
