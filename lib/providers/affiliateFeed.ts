import type { Product, SearchOptions, SearchProvider } from "../types";

/**
 * Generic adapter for Indian affiliate-network product feeds (Cuelinks,
 * EarnKaro, Admitad…). These can cover stores without a public product API,
 * such as Tata CLiQ Luxury, Nykaa, Ajio, Myntra or Pepperfry.
 *
 * Env:
 *   AFFILIATE_FEED_NETWORK  "cuelinks" | "earnkaro" | "admitad"
 *   AFFILIATE_FEED_URL      the feed or search endpoint the network gives you
 *   AFFILIATE_FEED_API_KEY  the network's API key
 *
 * TODO(feeds): pick the network, then:
 *   1. Download its product feed (CSV/XML/JSON) on a schedule into a store
 *      (Postgres / Typesense / Meilisearch), or call its search endpoint here.
 *   2. Map each row to `Product`, setting `retailerId` from the merchant's
 *      domain (see RETAILERS in lib/retailers.ts) and `tier` from that retailer.
 *   3. Use the network's own deep links as `productUrl`, or rely on
 *      lib/linkWrapper.ts to convert plain URLs.
 * Data must come from the feed/API only: no scraping.
 */

const env = () => ({
  network: process.env.AFFILIATE_FEED_NETWORK,
  url: process.env.AFFILIATE_FEED_URL,
  key: process.env.AFFILIATE_FEED_API_KEY,
});

export const affiliateFeedProvider: SearchProvider = {
  id: "affiliate-feed",
  name: "Affiliate network feed",
  tier: "premium",
  enabled() {
    const e = env();
    return Boolean(e.network && e.url && e.key);
  },
  async search(_q: string, _opts: SearchOptions): Promise<Product[]> {
    throw new Error("Affiliate feed adapter is not implemented yet (see TODO in affiliateFeed.ts)");
  },
};
