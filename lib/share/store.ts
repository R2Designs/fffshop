import { singleton } from "../cache";
import type { ShareInput, SharedWishlist } from "./types";
import { newShareId } from "./types";

/**
 * Where shared lists live. Who may edit a share is decided by the caller
 * (edit token or signed-in owner); the store just checks the token hash.
 */
export interface ShareStore {
  get(id: string): Promise<SharedWishlist | null>;
  create(input: ShareInput, opts: { tokenHash: string; userId?: string }): Promise<SharedWishlist>;
  /** Returns null when the share doesn't exist or `canEdit` refuses. */
  update(
    id: string,
    input: ShareInput,
    canEdit: (owner: { tokenHash: string; userId?: string }) => boolean,
  ): Promise<SharedWishlist | null>;
  remove(id: string, canEdit: (owner: { tokenHash: string; userId?: string }) => boolean): Promise<boolean>;
}

type Row = SharedWishlist & { tokenHash: string };

const strip = ({ tokenHash: _t, ...share }: Row): SharedWishlist => share;

/**
 * In-memory store for local development without a database. Shares vanish on
 * restart and aren't visible across serverless instances, so it is never used
 * in production (see lib/share/index.ts).
 */
export function memoryShareStore(): ShareStore {
  const rows = singleton("shareRows", () => new Map<string, Row>());
  return {
    async get(id) {
      const row = rows.get(id);
      return row ? strip(row) : null;
    },
    async create(input, { tokenHash, userId }) {
      const now = Date.now();
      const row: Row = { ...input, id: newShareId(), userId, tokenHash, createdAt: now, updatedAt: now };
      rows.set(row.id, row);
      return strip(row);
    },
    async update(id, input, canEdit) {
      const row = rows.get(id);
      if (!row || !canEdit(row)) return null;
      const next: Row = { ...row, ...input, updatedAt: Date.now() };
      rows.set(id, next);
      return strip(next);
    },
    async remove(id, canEdit) {
      const row = rows.get(id);
      if (!row || !canEdit(row)) return false;
      return rows.delete(id);
    },
  };
}
