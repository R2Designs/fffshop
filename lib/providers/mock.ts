import { queryCategories, relevance } from "../matching";
import { getMockProduct, hash, MOCK_PRODUCTS } from "../mockData";
import type { LookupOptions, Product, SearchOptions, SearchProvider } from "../types";

/** Resolve after `ms`, or reject early if the signal aborts. */
function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(signal.reason ?? new Error("aborted"));
      },
      { once: true },
    );
  });
}

/**
 * With FFFSHOP_MOCK_PRICE_DRIFT=1, lookups move each sample price by a
 * deterministic -12%…+5% that changes once a day, so the price-drop job has
 * something to find in development. Search results are never drifted.
 */
function drifted(p: Product, now = new Date()): Product {
  if (process.env.FFFSHOP_MOCK_PRICE_DRIFT !== "1") return p;
  const day = now.toISOString().slice(0, 10);
  const pct = ((hash(`${p.id}:${day}`) % 18) - 12) / 100;
  const price = Math.max(99, Math.round((p.price * (1 + pct)) / 10) * 10 - 1);
  return { ...p, price, mrp: p.mrp && p.mrp > price ? p.mrp : undefined };
}

/**
 * Offline provider backed by the seed catalogue in lib/mockData.ts.
 * It spans every tier and store, so `tier` here is only nominal.
 * Disable with FFFSHOP_DISABLE_MOCK=1 once real providers are live.
 */
export const mockProvider: SearchProvider = {
  id: "mock",
  name: "goshopp sample catalogue",
  tier: "everyday",
  enabled: () => process.env.FFFSHOP_DISABLE_MOCK !== "1",
  async search(q: string, { limit, signal }: SearchOptions): Promise<Product[]> {
    // Simulate a little network latency so loading states are visible in dev.
    await delay(180 + Math.random() * 220, signal);
    const cats = queryCategories(q);
    return MOCK_PRODUCTS.map((p) => ({ p, r: relevance(p, q, cats) }))
      .filter((x) => x.r > 0)
      .sort((a, b) => b.r - a.r)
      .slice(0, limit)
      .map((x) => x.p);
  },
  async lookup(ids: string[], _opts: LookupOptions): Promise<Product[]> {
    return ids.flatMap((id) => {
      const p = getMockProduct(id);
      return p ? [drifted(p)] : [];
    });
  },
};
