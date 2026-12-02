import type { Mode, PagedSection, ResultSection } from "./types";

/**
 * Per-section, cursor-based paging for search results.
 *
 * Each section (premium / everyday / budget) pages on its own, so a big shelf
 * such as "Best deals" never pushes the other shelves off the first screen.
 * Cursors are opaque to the client: today they hold an offset into the ranked
 * list, but a live provider with its own page tokens can put those in here
 * later without changing the API or the UI.
 */

/** Cards per section in the first response. "all" shows three shelves, so each gets fewer. */
export function firstPageSize(mode: Mode): number {
  return mode === "all" ? 12 : 24;
}

/** Cards per "load more" request. Divisible by 2, 3, 4 and 6 grid columns. */
export const NEXT_PAGE_SIZE = 24;

/** Upper bound on how deep a cursor may reach. */
const MAX_OFFSET = 5000;

export interface Cursor {
  /** Section id the cursor continues. */
  s: string;
  /** Offset into that section's ranked products. */
  o: number;
}

export function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify({ v: 1, s: c.s, o: c.o })).toString("base64url");
}

/** Parse a cursor from the query string; null when it is malformed. */
export function decodeCursor(raw: string): Cursor | null {
  if (!raw || raw.length > 200) return null;
  try {
    const c: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof c !== "object" || c === null) return null;
    const { v, s, o } = c as Record<string, unknown>;
    if (v !== 1 || typeof s !== "string" || !/^[a-z]{1,20}$/.test(s)) return null;
    if (typeof o !== "number" || !Number.isInteger(o) || o < 0 || o > MAX_OFFSET) return null;
    return { s, o };
  } catch {
    return null;
  }
}

/** One page of a section, with the cursor for the page after it (null at the end). */
export function pageOf(section: ResultSection, offset: number, size: number): PagedSection {
  const total = section.products.length;
  const end = offset + size;
  return {
    ...section,
    products: section.products.slice(offset, end),
    total,
    nextCursor: end < total ? encodeCursor({ s: section.id, o: end }) : null,
  };
}
