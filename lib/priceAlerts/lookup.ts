import { enabledProviders } from "../providers";
import type { Product, SearchProvider } from "../types";

const PROVIDER_TIMEOUT_MS = 20_000;

async function withTimeout(p: SearchProvider, ids: string[], parent: AbortSignal): Promise<Product[]> {
  if (!p.lookup || ids.length === 0) return [];
  const ac = new AbortController();
  const onAbort = () => ac.abort(parent.reason);
  parent.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => ac.abort(new Error(`${p.id} lookup timed out`)), PROVIDER_TIMEOUT_MS);
  try {
    return await p.lookup(ids, { signal: ac.signal });
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", onAbort);
  }
}

/**
 * Current listing for each product id, asking every enabled provider that
 * supports lookup. Live providers are asked first; the sample catalogue only
 * fills ids nobody else recognised. Ids no provider knows are missing from the map.
 */
export async function lookupCurrent(ids: string[], signal: AbortSignal): Promise<Map<string, Product>> {
  const found = new Map<string, Product>();
  const providers = enabledProviders()
    .filter((p) => typeof p.lookup === "function")
    .sort((a, b) => Number(a.id === "mock") - Number(b.id === "mock"));
  let pending = [...new Set(ids)];
  for (const p of providers) {
    if (pending.length === 0) break;
    try {
      for (const product of await withTimeout(p, pending, signal)) {
        const price = Math.round(Number(product.price));
        if (!pending.includes(product.id) || !Number.isFinite(price) || price <= 0) continue;
        found.set(product.id, { ...product, price });
      }
    } catch (err) {
      if (signal.aborted) throw err;
      console.warn(`[price-alerts] ${p.id} lookup failed:`, err instanceof Error ? err.message : err);
    }
    pending = pending.filter((id) => !found.has(id));
  }
  return found;
}
