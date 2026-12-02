import "server-only";
import { rank } from "./ranking";
import { searchProducts } from "./search";
import type { ResultSection } from "./types";

const PER_SECTION = 6;

/**
 * The "all"-mode sections for a guide's query, trimmed for a landing page.
 * Never throws: a slow or failing provider just means a page without picks.
 */
export async function getGuidePicks(query: string): Promise<ResultSection[]> {
  try {
    const products = await searchProducts(query, undefined, AbortSignal.timeout(6000));
    return rank(products, "all").map((s) => ({ ...s, products: s.products.slice(0, PER_SECTION) }));
  } catch (err) {
    console.warn(`[guides] picks for "${query}" failed:`, String(err));
    return [];
  }
}
