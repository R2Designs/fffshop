"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { getRetailer } from "@/lib/retailers";
import { recordClick } from "@/lib/taste";
import type { Product } from "@/lib/types";
import { formatINR, PriceTag } from "./PriceTag";
import { SHAPE_CLASS, type TileShape, type TileSize } from "./tileLayout";

const EASE = [0.22, 1, 0.36, 1] as const;

/** /go link with the product URL as an allowlisted fallback for other server instances. */
export function goHref(p: Product): string {
  return `/go/${encodeURIComponent(p.id)}?u=${encodeURIComponent(p.productUrl)}`;
}

const SIZES: Record<TileSize, string> = {
  "1x1": "(min-width: 1536px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  "1x2": "(min-width: 1536px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  "2x1": "(min-width: 1536px) 40vw, (min-width: 1024px) 50vw, (min-width: 768px) 66vw, 100vw",
  "2x2": "(min-width: 1536px) 40vw, (min-width: 1024px) 50vw, (min-width: 768px) 66vw, 100vw",
};

type Props = {
  product: Product;
  index: number;
  size: TileSize;
  shape: TileShape;
  query: string;
  nearYou: boolean;
  lowest: boolean;
  priority?: boolean;
};

/**
 * One product tile: image, frosted price pill, one-line serif name.
 * The retailer is intentionally not shown on the tile; it is in the
 * aria-label and in a small tooltip on hover/focus.
 */
export function ProductTile({ product: p, index, size, shape, query, nearYou, lowest, priority }: Props) {
  const retailer = getRetailer(p.retailerId);
  const store = retailer?.name ?? "the store";
  // Spoken after the image's alt text (the title), forming the link's accessible name.
  const details = `, ${formatINR(p.price)}${
    p.mrp && p.mrp > p.price ? ` (MRP ${formatINR(p.mrp)})` : ""
  } at ${store}${lowest ? ", lowest price" : ""}${nearYou ? ", delivers near you" : ""}. Opens in a new tab.`;

  return (
    <motion.a
      href={goHref(p)}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() =>
        recordClick({ productId: p.id, retailerId: p.retailerId, tier: p.tier, price: p.price, query })
      }
      className="group relative flex w-full min-w-0 flex-col rounded-[24px] outline-offset-4"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ duration: 0.55, ease: EASE, delay: (index % 8) * 0.04 }}
      whileHover={{ y: -4, transition: { duration: 0.4, ease: EASE } }}
    >
      <div
        className={`from-blush/70 via-creme to-lavande/70 relative min-h-0 flex-1 overflow-hidden bg-gradient-to-br shadow-[0_10px_30px_-18px_rgba(46,42,51,0.35)] transition-shadow duration-[400ms] group-hover:shadow-[0_24px_48px_-20px_rgba(46,42,51,0.4)] ${SHAPE_CLASS[shape]}`}
      >
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt={p.title}
            fill
            sizes={SIZES[size]}
            priority={priority}
            className="object-cover transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <span className="sr-only">{p.title}</span>
        )}

        {/* Badges and price are spoken via the link's aria-label, so hide the duplicates. */}
        <div
          aria-hidden
          className={`absolute flex flex-col items-start gap-1 ${
            shape === "round"
              ? "top-3 left-3"
              : shape === "pill"
                ? "top-8 left-1/2 -translate-x-1/2 items-center"
                : "top-[22%] left-1/2 -translate-x-1/2 items-center"
          }`}
        >
          {lowest && (
            <span className="bg-beurre text-ink rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm">
              Lowest price
            </span>
          )}
          {nearYou && (
            <span className="bg-pistache/90 text-ink rounded-full px-2.5 py-0.5 text-[11px] font-medium shadow-sm">
              Near you
            </span>
          )}
        </div>

        <PriceTag
          aria-hidden
          price={p.price}
          mrp={p.mrp}
          className={`absolute ${shape === "pill" ? "bottom-8 left-1/2 -translate-x-1/2" : "bottom-3 left-3"}`}
        />

        {/* Retailer tooltip: hover/focus only, hidden from AT (it's in the aria-label). */}
        <span
          aria-hidden
          className="bg-ink/85 text-creme pointer-events-none absolute top-3 right-3 translate-y-1 rounded-full px-2 py-0.5 text-[10px] opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          style={
            shape === "round"
              ? undefined
              : {
                  top: "auto",
                  bottom: shape === "pill" ? "4.5rem" : "3.25rem",
                  right: "50%",
                  transform: "translateX(50%)",
                }
          }
        >
          {store}
        </span>
      </div>
      <span className="sr-only">{details}</span>
      <p
        aria-hidden
        className="text-ink mt-2 truncate px-1 font-serif text-[15px] leading-tight sm:text-base"
      >
        {p.title}
      </p>
    </motion.a>
  );
}
