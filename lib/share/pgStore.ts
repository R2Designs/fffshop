import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { sharedWishlists } from "../db/schema/share";
import type { ShareStore } from "./store";
import { newShareId, type SharedWishlist } from "./types";

type Row = typeof sharedWishlists.$inferSelect;

const toShare = (r: Row): SharedWishlist => ({
  id: r.id,
  title: r.title,
  ownerName: r.ownerName ?? undefined,
  userId: r.userId ?? undefined,
  items: r.items,
  createdAt: r.createdAt.getTime(),
  updatedAt: r.updatedAt.getTime(),
});

const owner = (r: Row) => ({ tokenHash: r.tokenHash, userId: r.userId ?? undefined });

/** Postgres-backed share store (table: shared_wishlists). */
export function pgShareStore(): ShareStore {
  const find = async (id: string) =>
    (await getDb().select().from(sharedWishlists).where(eq(sharedWishlists.id, id)).limit(1))[0];

  return {
    async get(id) {
      const row = await find(id);
      return row ? toShare(row) : null;
    },
    async create(input, { tokenHash, userId }) {
      const [row] = await getDb()
        .insert(sharedWishlists)
        .values({
          id: newShareId(),
          userId: userId ?? null,
          tokenHash,
          title: input.title,
          ownerName: input.ownerName ?? null,
          items: input.items,
        })
        .returning();
      return toShare(row);
    },
    async update(id, input, canEdit) {
      const row = await find(id);
      if (!row || !canEdit(owner(row))) return null;
      const [next] = await getDb()
        .update(sharedWishlists)
        .set({
          title: input.title,
          ownerName: input.ownerName ?? null,
          items: input.items,
          updatedAt: new Date(),
        })
        .where(eq(sharedWishlists.id, id))
        .returning();
      return next ? toShare(next) : null;
    },
    async remove(id, canEdit) {
      const row = await find(id);
      if (!row || !canEdit(owner(row))) return false;
      await getDb().delete(sharedWishlists).where(eq(sharedWishlists.id, id));
      return true;
    },
  };
}
