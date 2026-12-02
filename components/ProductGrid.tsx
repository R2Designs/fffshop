"use client";

import { getRetailer } from "@/lib/retailers";
import type { Product } from "@/lib/types";
import { ProductTile } from "./ProductTile";
import { GRID_CLASS, SIZE_CLASS, tileLayout } from "./tileLayout";

type Props = {
  products: Product[];
  query: string;
  /** Give the first tile the 2×2 hero treatment. */
  hero: boolean;
  /** Mark the first tile "Lowest price" (Budget mode). */
  markLowest: boolean;
  /** A pincode is set, so quick-commerce tiles get "Near you". */
  hasPincode: boolean;
};

/** Dribbble-style bento grid with a deliberate size/shape rhythm. */
export function ProductGrid({ products, query, hero, markLowest, hasPincode }: Props) {
  return (
    <ul className={GRID_CLASS} role="list">
      {products.map((p, i) => {
        const { size, shape } = tileLayout(i, hero);
        return (
          <li key={p.id} className={`flex min-w-0 ${SIZE_CLASS[size]}`}>
            <ProductTile
              product={p}
              index={i}
              size={size}
              shape={shape}
              query={query}
              nearYou={hasPincode && Boolean(getRetailer(p.retailerId)?.quickCommerce)}
              lowest={markLowest && i === 0}
              priority={hero && i === 0}
            />
          </li>
        );
      })}
    </ul>
  );
}

