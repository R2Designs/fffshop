import { foreignKey, index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { wishlistItems } from "./userData";

/**
 * Price-drop alerts: one row per (user, saved product) with alerts turned on.
 * The baseline is wishlist_items.price (the price when saved); removing the
 * item from the wishlist removes its alert.
 */
export const priceWatches = pgTable(
  "price_watches",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    /** Alert at or below this price (rupees) instead of the default % drop. */
    targetPrice: integer("target_price"),
    /** Default 5 when null. */
    minDropPct: integer("min_drop_pct"),
    lastNotifiedPrice: integer("last_notified_price"),
    lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.productId] }),
    foreignKey({
      columns: [t.userId, t.productId],
      foreignColumns: [wishlistItems.userId, wishlistItems.productId],
      name: "price_watches_wishlist_item_fk",
    }).onDelete("cascade"),
    index("price_watches_product_id_idx").on(t.productId),
  ],
);

/** Price history per product, one row per daily check. */
export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    productId: text("product_id").notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
    price: integer("price").notNull(),
    mrp: integer("mrp"),
  },
  (t) => [primaryKey({ columns: [t.productId, t.checkedAt] })],
);
