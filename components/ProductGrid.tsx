"use client";

import { AnimatePresence } from "framer-motion";
import { getRetailer } from "@/lib/retailers";
import type { Product } from "@/lib/types";
import { useSaved } from "@/lib/wishlist";
import { ProductCard } from "./ProductCard";

export const GRID_CLASS =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 sm:gap-x-6 sm:gap-y-10";

type Props = {
  products: Product[];
  query: string;
  /** Mark the first card "Lowest price" (Budget mode). */
  markLowest?: boolean;
  /** A pincode is set, so quick-commerce cards get "Near you". */
  hasPincode?: boolean;
  priorityFirst?: boolean;
  /** Optional content under each card. */
  renderFooter?: (p: Product) => React.ReactNode;
  /** Per-product reason badges (personal picks). */
  reasons?: Map<string, string>;
  /** Shared-layout scope; give a second grid on the same page its own. */
  layoutScope?: string;
};

/**
 * Uniform listing grid. Cards are keyed by product id and use layout
 * animation, so switching modes visibly reshuffles shared cards into place.
 */
export function ProductGrid({
  products,
  query,
  markLowest = false,
  hasPincode = false,
  priorityFirst,
  renderFooter,
  reasons,
  layoutScope,
}: Props) {
  const saved = useSaved();
  return (
    <ul className={GRID_CLASS} role="list">
      <AnimatePresence mode="popLayout" initial={true}>
        {products.map((p, i) => (
          <ProductCard
            key={p.id}
            product={p}
            index={i}
            query={query}
            saved={saved.has(p.id)}
            nearYou={hasPincode && Boolean(getRetailer(p.retailerId)?.quickCommerce)}
            lowest={markLowest && i === 0}
            priority={priorityFirst && i < 4}
            footer={renderFooter?.(p)}
            reason={reasons?.get(p.id) || undefined}
            layoutScope={layoutScope}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}
