import type { Product } from "@/lib/types";
import type { SavedProduct } from "@/lib/savedProduct";

/** Saved snapshots render with the normal product card. */
export function savedToProduct(s: SavedProduct): Product {
  return {
    id: s.id,
    title: s.title,
    brand: s.brand,
    price: s.price,
    mrp: s.mrp,
    currency: "INR",
    imageUrl: s.imageUrl,
    productUrl: s.productUrl,
    retailerId: s.retailerId,
    tier: s.tier,
  };
}
