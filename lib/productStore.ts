import { LRUCache, singleton } from "./cache";
import { getMockProduct } from "./mockData";
import type { Product } from "./types";

/**
 * id → product for products we have recently served, so /go/[id] can find the
 * destination URL. Mock products are always resolvable. Real products also
 * carry a `u` fallback on the /go link (checked against the retailer allowlist)
 * because serverless instances don't share memory.
 */
const store = singleton("productStore", () => new LRUCache<Product>(5000, 24 * 60 * 60 * 1000));

export function rememberProducts(products: Product[]): void {
  for (const p of products) store.set(p.id, p);
}

export function findProduct(id: string): Product | undefined {
  return store.get(id) ?? getMockProduct(id);
}
