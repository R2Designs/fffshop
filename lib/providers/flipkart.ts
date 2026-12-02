import { LRUCache, singleton } from "../cache";
import { createRateLimiter } from "../rateLimit";
import type { LookupOptions, Product, SearchOptions, SearchProvider } from "../types";

/**
 * Flipkart Affiliate API.
 *
 * Env:
 *   FLIPKART_AFFILIATE_ID     sent as the Fk-Affiliate-Id header
 *   FLIPKART_AFFILIATE_TOKEN  sent as the Fk-Affiliate-Token header
 *
 * Limits we respect:
 *   - 20 requests/second (token bucket below, shared by every call in this process)
 *   - Category feed URLs expire after ~10 hours, so they are cached for at most 9h.
 *
 * Field names follow the Product Feed 1.0 docs (productBaseInfoV1 …). The
 * search and product-by-id responses are read defensively (results under
 * "products" or "productInfoList", or a bare item), because Flipkart's docs
 * only spell out the feed shape. Once keys are set, GET /api/admin/providers
 * shows the raw response keys and the first mapped product, to confirm this.
 */

export const API = "https://affiliate-api.flipkart.net/affiliate";
const FEED_TTL_MS = 9 * 60 * 60 * 1000; // stay safely under the ~10h expiry

const acquire = singleton("flipkartLimiter", () => createRateLimiter(20));
const feedCache = singleton("flipkartFeeds", () => new LRUCache<Record<string, string>>(4, FEED_TTL_MS));

const creds = () => ({
  id: process.env.FLIPKART_AFFILIATE_ID,
  token: process.env.FLIPKART_AFFILIATE_TOKEN,
});

export async function fkFetch(url: string, signal: AbortSignal): Promise<unknown> {
  const { id, token } = creds();
  await acquire(signal);
  const res = await fetch(url, {
    signal,
    headers: { "Fk-Affiliate-Id": id ?? "", "Fk-Affiliate-Token": token ?? "", Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Flipkart API ${res.status}`);
  return res.json();
}

/**
 * Category → feed URL map from the API directory listing. The URLs embed an
 * expiry, so never keep them longer than FEED_TTL_MS.
 * (Not used by keyword search yet; kept for future category browsing.)
 */
export async function getCategoryFeeds(signal: AbortSignal): Promise<Record<string, string>> {
  const cached = feedCache.get("feeds");
  if (cached) return cached;
  const { id } = creds();
  const data = (await fkFetch(`${API}/api/${id}.json`, signal)) as {
    apiGroups?: {
      affiliate?: { apiListings?: Record<string, { availableVariants?: Record<string, { get?: string }> }> };
    };
  };
  const listings = data.apiGroups?.affiliate?.apiListings ?? {};
  const feeds: Record<string, string> = {};
  for (const [cat, listing] of Object.entries(listings)) {
    const url = Object.values(listing.availableVariants ?? {})[0]?.get;
    if (url) feeds[cat] = url;
  }
  feedCache.set("feeds", feeds, FEED_TTL_MS);
  return feeds;
}

type FkPrice = { amount?: number };
export type FkProduct = {
  productBaseInfoV1?: {
    productId?: string;
    title?: string;
    productBrand?: string;
    productUrl?: string;
    imageUrls?: Record<string, string>;
    flipkartSpecialPrice?: FkPrice;
    flipkartSellingPrice?: FkPrice;
    maximumRetailPrice?: FkPrice;
    /** A JSON string in the docs, e.g. '[[{"title":"Home"},{"title":"Kettles"}]]'. */
    categoryPath?: string;
    inStock?: boolean;
  };
};

/** Results may sit under "products" or "productInfoList", or be a single bare item. */
export function extractItems(data: unknown): FkProduct[] {
  if (!data || typeof data !== "object") return [];
  const d = data as { products?: unknown; productInfoList?: unknown; productBaseInfoV1?: unknown };
  if (Array.isArray(d.products)) return d.products as FkProduct[];
  if (Array.isArray(d.productInfoList)) return d.productInfoList as FkProduct[];
  if (d.productBaseInfoV1) return [d as FkProduct];
  return [];
}

/** Turn Flipkart's categoryPath (JSON string or plain text) into "Home > Kettles". */
function readableCategory(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const titles: string[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object" && typeof (v as { title?: unknown }).title === "string")
        titles.push((v as { title: string }).title);
    };
    walk(parsed);
    if (titles.length) return titles.join(" > ");
  } catch {
    // not JSON: use as-is
  }
  return raw;
}

const ID_PREFIX = "flipkart--";

export function toProduct(item: FkProduct): Product[] {
  const b = item.productBaseInfoV1;
  if (b?.inStock === false) return [];
  const price = b?.flipkartSpecialPrice?.amount ?? b?.flipkartSellingPrice?.amount;
  if (!b?.productId || !b.title || !b.productUrl || !price) return [];
  const images = b.imageUrls ?? {};
  return [
    {
      id: `${ID_PREFIX}${b.productId}`,
      title: b.title,
      brand: b.productBrand || undefined,
      price,
      mrp: b.maximumRetailPrice?.amount,
      currency: "INR",
      imageUrl: images["400x400"] ?? images["200x200"] ?? Object.values(images)[0] ?? "",
      productUrl: b.productUrl,
      retailerId: "flipkart",
      tier: "budget",
      category: readableCategory(b.categoryPath),
    },
  ];
}

export const flipkartProvider: SearchProvider = {
  id: "flipkart",
  name: "Flipkart Affiliate API",
  tier: "budget",
  enabled() {
    const { id, token } = creds();
    return Boolean(id && token);
  },
  async search(q: string, { limit, signal }: SearchOptions): Promise<Product[]> {
    const url = `${API}/1.0/search.json?query=${encodeURIComponent(q)}&resultCount=${Math.min(limit, 10)}`;
    return extractItems(await fkFetch(url, signal)).flatMap(toProduct);
  },
  /**
   * Current price for saved Flipkart products, one Product API call per id
   * (shares the 20 req/s limiter with search).
   */
  async lookup(ids: string[], { signal }: LookupOptions): Promise<Product[]> {
    const out: Product[] = [];
    for (const id of ids) {
      if (!id.startsWith(ID_PREFIX)) continue;
      const pid = id.slice(ID_PREFIX.length);
      try {
        const data = await fkFetch(`${API}/1.0/product.json?id=${encodeURIComponent(pid)}`, signal);
        out.push(...extractItems(data).flatMap(toProduct));
      } catch (err) {
        if (signal.aborted) throw err;
        // Delisted or temporarily failing: skip this id, keep checking the rest.
      }
    }
    return out;
  },
};
