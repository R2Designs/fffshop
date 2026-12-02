import { queryCategories, relevance } from "../matching";
import { MOCK_PRODUCTS } from "../mockData";
import type { Product, SearchOptions, SearchProvider } from "../types";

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
 * Offline provider backed by the seed catalogue in lib/mockData.ts.
 * It spans every tier and store, so `tier` here is only nominal.
 * Disable with FFFSHOP_DISABLE_MOCK=1 once real providers are live.
 */
export const mockProvider: SearchProvider = {
  id: "mock",
  name: "fffshop sample catalogue",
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
};
