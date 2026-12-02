import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { SavedProduct } from "../../savedProduct";
import { users } from "./auth";

/**
 * Shared wishlists: a published, read-only snapshot behind /w/<id>.
 * Editable with the edit token (stored only as a SHA-256 hash) or, when
 * created while signed in, by the owning account.
 */
export const sharedWishlists = pgTable(
  "shared_wishlists",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    title: text("title").notNull(),
    ownerName: text("owner_name"),
    items: jsonb("items").$type<SavedProduct[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("shared_wishlists_user_id_idx").on(t.userId)],
);
