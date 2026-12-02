import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { userProfiles, wishlistItems } from "./db/schema";
import { findProduct } from "./productStore";
import { isRetailerUrl } from "./retailers";
import {
  isValidPincode,
  MAX_CLICKS,
  MAX_SAVED,
  MAX_SEARCHES,
  toSavedProduct,
  type SavedProduct,
  type UserData,
} from "./savedProduct";
import type { ClickEvent } from "./taste";

/**
 * Server side of the account sync: the signed-in user's wishlist and profile
 * in Postgres. Route handlers in app/api/me/* call these after checking the
 * session; nothing here trusts a user id from the client.
 */

type Row = typeof wishlistItems.$inferSelect;

function rowToSaved(r: Row): SavedProduct {
  return {
    id: r.productId,
    title: r.title,
    ...(r.brand ? { brand: r.brand } : {}),
    price: r.price,
    ...(r.mrp ? { mrp: r.mrp } : {}),
    imageUrl: r.imageUrl,
    productUrl: r.productUrl,
    retailerId: r.retailerId,
    tier: r.tier,
    savedAt: r.savedAt.getTime(),
  };
}

function savedToRow(userId: string, s: SavedProduct): typeof wishlistItems.$inferInsert {
  return {
    userId,
    productId: s.id,
    title: s.title,
    brand: s.brand ?? null,
    price: s.price,
    mrp: s.mrp ?? null,
    imageUrl: s.imageUrl,
    productUrl: s.productUrl,
    retailerId: s.retailerId,
    tier: s.tier,
    savedAt: new Date(s.savedAt),
  };
}

/**
 * Snapshots come from the browser, so only accept links to known stores and
 * images that are ours or https. Shared lists render these to other people.
 */
export function isTrustedSnapshot(s: SavedProduct): boolean {
  const img = s.imageUrl;
  const imgOk = (img.startsWith("/") && !img.startsWith("//")) || img.startsWith("https://");
  return imgOk && isRetailerUrl(s.productUrl);
}

export async function getWishlist(userId: string): Promise<SavedProduct[]> {
  const rows = await getDb()
    .select()
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId))
    .orderBy(asc(wishlistItems.savedAt));
  return rows.map(rowToSaved);
}

export async function getUserData(userId: string): Promise<UserData> {
  const db = getDb();
  const [wishlist, profile] = await Promise.all([
    getWishlist(userId),
    db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1),
  ]);
  const p = profile[0];
  return {
    wishlist,
    pincode: p?.pincode ?? null,
    recentSearches: p?.recentSearches ?? [],
    clicks: p?.clicks ?? [],
  };
}

/** Keep only the newest MAX_SAVED items. */
async function trimWishlist(userId: string): Promise<void> {
  await getDb().execute(sql`
    delete from ${wishlistItems}
    where ${wishlistItems.userId} = ${userId}
      and ${wishlistItems.productId} in (
        select ${wishlistItems.productId} from ${wishlistItems}
        where ${wishlistItems.userId} = ${userId}
        order by ${wishlistItems.savedAt} desc
        offset ${MAX_SAVED}
      )`);
}

/** Save a product. Re-saving keeps the original snapshot (and its baseline price). */
export async function addWishlistItem(userId: string, item: SavedProduct): Promise<boolean> {
  if (!isTrustedSnapshot(item)) return false;
  await getDb().insert(wishlistItems).values(savedToRow(userId, item)).onConflictDoNothing();
  await trimWishlist(userId);
  return true;
}

export async function removeWishlistItem(userId: string, productId: string): Promise<void> {
  await getDb()
    .delete(wishlistItems)
    .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)));
}

export async function saveProfile(
  userId: string,
  p: { pincode: string | null; recentSearches: string[]; clicks: ClickEvent[] },
): Promise<void> {
  const values = {
    pincode: p.pincode && isValidPincode(p.pincode) ? p.pincode : null,
    recentSearches: p.recentSearches.slice(0, MAX_SEARCHES),
    clicks: p.clicks.slice(-MAX_CLICKS),
    updatedAt: new Date(),
  };
  await getDb()
    .insert(userProfiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: userProfiles.userId, set: values });
}

/**
 * First sign-in on a browser: fold that browser's anonymous data into the
 * account and return the combined result, which the browser then adopts.
 *
 * - Wishlist: union. Items already in the account keep their snapshot; old
 *   id-only entries are resolved via the product store when possible.
 * - Pincode: the account's wins; the browser's fills it in if unset.
 * - Searches: this browser's first (most recent), then the account's, de-duped.
 * - Clicks: union by (productId, at), oldest first.
 */
export async function mergeUserData(
  userId: string,
  local: UserData & { legacyIds: string[] },
): Promise<UserData> {
  const server = await getUserData(userId);

  const resolved = local.legacyIds
    .map((id) => findProduct(id))
    .filter((p) => p !== undefined)
    .map((p) => toSavedProduct(p));
  const incoming = [...resolved, ...local.wishlist].filter(isTrustedSnapshot);
  if (incoming.length) {
    await getDb()
      .insert(wishlistItems)
      .values(incoming.slice(-MAX_SAVED).map((s) => savedToRow(userId, s)))
      .onConflictDoNothing();
    await trimWishlist(userId);
  }

  const seen = new Set<string>();
  const recentSearches = [...local.recentSearches, ...server.recentSearches]
    .filter((s) => {
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, MAX_SEARCHES);

  const clickMap = new Map<string, ClickEvent>();
  for (const c of [...server.clicks, ...local.clicks]) clickMap.set(`${c.productId}@${c.at}`, c);
  const clicks = [...clickMap.values()].sort((a, b) => a.at - b.at).slice(-MAX_CLICKS);

  const pincode = server.pincode ?? local.pincode;
  await saveProfile(userId, { pincode, recentSearches, clicks });

  return { wishlist: await getWishlist(userId), pincode, recentSearches, clicks };
}
