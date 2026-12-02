import { index, jsonb, numeric, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { ClickEvent } from "../../taste";
import type { Tier } from "../../types";
import { users } from "./auth";

/**
 * One row per saved ("hearted") product. The product fields are a snapshot
 * taken when it was saved, so `price` is the baseline for price-drop alerts
 * and a shared list can render without re-running a search.
 */
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    title: text("title").notNull(),
    brand: text("brand"),
    price: numeric("price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    mrp: numeric("mrp", { precision: 12, scale: 2, mode: "number" }),
    imageUrl: text("image_url").notNull(),
    productUrl: text("product_url").notNull(),
    retailerId: text("retailer_id").notNull(),
    tier: text("tier").$type<Tier>().notNull(),
    savedAt: timestamp("saved_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.productId] }),
    index("wishlist_items_product_id_idx").on(t.productId),
  ],
);

/** Everything else that used to live only in localStorage. */
export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  pincode: text("pincode"),
  /** Most recent first, max 20. */
  recentSearches: jsonb("recent_searches").$type<string[]>().notNull().default([]),
  /** Oldest first, max 200 (feeds the taste profile). */
  clicks: jsonb("clicks").$type<ClickEvent[]>().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
