import { and, eq, isNotNull } from "drizzle-orm";
import { getDb } from "../db";
import { priceSnapshots, priceWatches, users, wishlistItems } from "../db/schema";
import type { AlertStore, PriceSnapshot, Watch, WatchSettings } from "./store";

/** Postgres store on the accounts tables (see lib/db/schema/alerts.ts). */
export class DbAlertStore implements AlertStore {
  async listActiveWatches(): Promise<Watch[]> {
    const rows = await getDb()
      .select({
        userId: priceWatches.userId,
        productId: priceWatches.productId,
        targetPrice: priceWatches.targetPrice,
        minDropPct: priceWatches.minDropPct,
        lastNotifiedPrice: priceWatches.lastNotifiedPrice,
        email: users.email,
        userName: users.name,
        baselinePrice: wishlistItems.price,
        title: wishlistItems.title,
        imageUrl: wishlistItems.imageUrl,
        productUrl: wishlistItems.productUrl,
        retailerId: wishlistItems.retailerId,
      })
      .from(priceWatches)
      .innerJoin(users, eq(users.id, priceWatches.userId))
      .innerJoin(
        wishlistItems,
        and(
          eq(wishlistItems.userId, priceWatches.userId),
          eq(wishlistItems.productId, priceWatches.productId),
        ),
      )
      .where(and(eq(users.emailVerified, true), isNotNull(users.email)));
    return rows.map((r) => ({
      userId: r.userId,
      email: r.email,
      userName: r.userName,
      baselinePrice: Number(r.baselinePrice),
      targetPrice: r.targetPrice,
      minDropPct: r.minDropPct,
      lastNotifiedPrice: r.lastNotifiedPrice,
      product: {
        id: r.productId,
        title: r.title,
        imageUrl: r.imageUrl,
        productUrl: r.productUrl,
        retailerId: r.retailerId,
      },
    }));
  }

  async recordSnapshots(snapshots: PriceSnapshot[]): Promise<void> {
    if (snapshots.length === 0) return;
    const db = getDb();
    for (let i = 0; i < snapshots.length; i += 500) {
      await db
        .insert(priceSnapshots)
        .values(
          snapshots.slice(i, i + 500).map((s) => ({
            productId: s.productId,
            checkedAt: s.checkedAt,
            price: Math.round(s.price),
            mrp: s.mrp == null ? null : Math.round(s.mrp),
          })),
        )
        .onConflictDoNothing();
    }
  }

  private where(userId: string, productId: string) {
    return and(eq(priceWatches.userId, userId), eq(priceWatches.productId, productId));
  }

  async markNotified(userId: string, productId: string, price: number, at: Date): Promise<void> {
    await getDb()
      .update(priceWatches)
      .set({ lastNotifiedPrice: Math.round(price), lastNotifiedAt: at })
      .where(this.where(userId, productId));
  }

  async rearm(userId: string, productId: string): Promise<void> {
    await getDb()
      .update(priceWatches)
      .set({ lastNotifiedPrice: null, lastNotifiedAt: null })
      .where(this.where(userId, productId));
  }

  async getUserWatches(userId: string) {
    return getDb()
      .select({
        productId: priceWatches.productId,
        targetPrice: priceWatches.targetPrice,
        minDropPct: priceWatches.minDropPct,
      })
      .from(priceWatches)
      .where(eq(priceWatches.userId, userId));
  }

  async isSaved(userId: string, productId: string): Promise<boolean> {
    const rows = await getDb()
      .select({ productId: wishlistItems.productId })
      .from(wishlistItems)
      .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)))
      .limit(1);
    return rows.length > 0;
  }

  async setWatch(userId: string, productId: string, settings: WatchSettings): Promise<void> {
    const values = { targetPrice: settings.targetPrice ?? null, minDropPct: settings.minDropPct ?? null };
    await getDb()
      .insert(priceWatches)
      .values({ userId, productId, ...values })
      .onConflictDoUpdate({ target: [priceWatches.userId, priceWatches.productId], set: values });
  }

  async removeWatch(userId: string, productId: string): Promise<void> {
    await getDb().delete(priceWatches).where(this.where(userId, productId));
  }

  async unsubscribe(userId: string, productId: string | "*"): Promise<void> {
    if (productId !== "*") return this.removeWatch(userId, productId);
    await getDb().delete(priceWatches).where(eq(priceWatches.userId, userId));
  }
}
