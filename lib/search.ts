import { LRUCache, singleton } from "./cache";
import { normalize } from "./matching";
import { rememberProducts } from "./productStore";
import { enabledProviders } from "./providers";
import { dedupe } from "./ranking";
import { getRetailer, isRetailerUrl } from "./retailers";
import type { Product, SearchProvider } from "./types";

const PROVIDER_TIMEOUT_MS = 2500;
const PER_PROVIDER_LIMIT = 200;
const CACHE_TTL_MS = 10 * 60 * 1000;

/** Normalised + de-duplicated products per (query, pincode), for 10 minutes. */
const cache = singleton("searchCache", () => new LRUCache<Product[]>(500, CACHE_TTL_MS));

/** Run one provider with its own 2.5s timeout; also aborts if the client goes away. */
async function runProvider(p: SearchProvider, q: string, pincode: string | undefined, parent: AbortSignal) {
  const ac = new AbortController();
  const onParentAbort = () => ac.abort(parent.reason);
  parent.addEventListener("abort", onParentAbort, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Race against the timer too, in case a provider ignores its signal.
    return await Promise.race([
      p.search(q, { limit: PER_PROVIDER_LIMIT, signal: ac.signal, pincode }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          ac.abort(new Error(`${p.id} timed out after ${PROVIDER_TIMEOUT_MS}ms`));
          reject(new Error(`${p.id} timed out`));
        }, PROVIDER_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", onParentAbort);
  }
}

/** Drop malformed items and make every product safe to render and link to. */
function sanitize(products: Product[]): Product[] {
  return products.flatMap((p) => {
    const retailer = getRetailer(p.retailerId);
    const price = Math.round(Number(p.price));
    if (!retailer || !p.id || !p.title || !Number.isFinite(price) || price <= 0) return [];
    if (!isRetailerUrl(p.productUrl)) return [];
    const mrp = p.mrp && p.mrp > price ? Math.round(p.mrp) : undefined;
    return [
      {
        ...p,
        title: p.title.trim().slice(0, 140),
        price,
        mrp,
        currency: "INR" as const,
        tier: retailer.tier,
        curatedScore: p.curatedScore === undefined ? undefined : Math.min(1, Math.max(0, p.curatedScore)),
      },
    ];
  });
}

export class AllProvidersFailedError extends Error {}

/**
 * Fan out to every enabled provider in parallel (2.5s timeout each), then
 * validate and de-duplicate. Cached per (query, pincode) for 10 minutes.
 */
export async function searchProducts(
  query: string,
  pincode: string | undefined,
  signal: AbortSignal,
): Promise<Product[]> {
  const key = `${normalize(query)}|${pincode ?? ""}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const providers = enabledProviders();
  const settled = await Promise.allSettled(providers.map((p) => runProvider(p, query, pincode, signal)));
  const merged: Product[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") merged.push(...r.value);
    else console.warn(`[search] provider ${providers[i].id} failed:`, String(r.reason));
  });
  if (providers.length > 0 && settled.every((r) => r.status === "rejected")) {
    throw new AllProvidersFailedError("All providers failed");
  }
  const products = dedupe(sanitize(merged));
  cache.set(key, products);
  rememberProducts(products);
  return products;
}
