"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import { getRetailer } from "@/lib/retailers";
import { isSampleListing } from "@/lib/sampleListing";
import { recordClick } from "@/lib/taste";
import type { Product } from "@/lib/types";
import { toggleSaved } from "@/lib/wishlist";
import { formatINR } from "./PriceTag";

const EASE = [0.22, 1, 0.36, 1] as const;

/** /go link with the product URL as an allowlisted fallback for other server instances. */
export function goHref(p: Product): string {
  return `/go/${encodeURIComponent(p.id)}?u=${encodeURIComponent(p.productUrl)}`;
}

type Props = {
  product: Product;
  index: number;
  query: string;
  saved: boolean;
  nearYou: boolean;
  lowest: boolean;
  priority?: boolean;
  /** Optional row under the card (e.g. a price-alert toggle on /saved). */
  footer?: React.ReactNode;
  /** Why this was picked for the visitor ("You like Smeg"); shown as a badge. */
  reason?: string;
  /** Prefix for the shared-layout id, so the same product can sit in two grids on one page. */
  layoutScope?: string;
};

/** Little burst of pastel dots when a product is saved. */
function HeartBurst() {
  const colors = ["#EEA7B0", "#C9B8EE", "#BFD8F0", "#C6E0C2", "#F3DFA2", "#EEA7B0"];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {colors.map((c, i) => {
        const angle = (i / colors.length) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 h-1.5 w-1.5 rounded-full"
            style={{ background: c }}
            initial={{ x: "-50%", y: "-50%", scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(angle) * 20 - 3, y: Math.sin(angle) * 20 - 3, scale: 1, opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
          />
        );
      })}
    </span>
  );
}

/**
 * Listing card: square photo with a heart and badges, then name, store,
 * rating and price. The whole card is one link through /go.
 */
export function ProductCard({
  product: p,
  index,
  query,
  saved,
  nearYou,
  lowest,
  priority,
  reason,
  layoutScope = "card",
  footer,
}: Props) {
  const retailer = getRetailer(p.retailerId);
  const store = retailer?.name ?? "the store";
  const [burst, setBurst] = useState(0);
  const sample = isSampleListing(p);
  const discount = !sample && p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  // Sample prices are made up, so never call one the lowest.
  lowest = lowest && !sample;
  const pick = (p.curatedScore ?? 0) >= 0.88;

  return (
    <motion.li
      layout
      layoutId={`${layoutScope}-${p.id}`}
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      transition={{
        layout: { type: "spring", stiffness: 300, damping: 32 },
        default: { duration: 0.55, ease: EASE, delay: Math.min(index % 24, 12) * 0.045 },
      }}
      className="group relative"
    >
      <a
        href={goHref(p)}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={() =>
          recordClick({
            productId: p.id,
            retailerId: p.retailerId,
            tier: p.tier,
            price: p.price,
            category: p.category,
            brand: p.brand,
            query,
          })
        }
        className="block rounded-2xl"
      >
        <div className="bg-soft relative aspect-square overflow-hidden rounded-2xl">
          {p.imageUrl ? (
            <Image
              src={p.imageUrl}
              alt={p.title}
              fill
              sizes="(min-width: 1536px) 16vw, (min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              priority={priority}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
            />
          ) : (
            <span className="sr-only">{p.title}</span>
          )}
          {/* soft sheen that sweeps across on hover */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />

          <div aria-hidden className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {lowest && (
              <motion.span
                initial={{ scale: 0, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.3 }}
                className="bg-beurre text-ink rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm"
              >
                Lowest price
              </motion.span>
            )}
            {!lowest && reason && (
              <span className="bg-lavande text-ink rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm">
                {reason}
              </span>
            )}
            {!lowest && !reason && pick && (
              <span className="text-ink rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold shadow-sm">
                goshopp pick
              </span>
            )}
            {nearYou && (
              <span className="bg-pistache text-ink rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm">
                Near you
              </span>
            )}
          </div>
        </div>

        <div className="mt-2.5 px-0.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] leading-snug font-semibold">{p.title}</h3>
            {p.rating && !sample ? (
              <span className="flex shrink-0 items-center gap-1 text-sm">
                <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                  <path d="m12 2.8 2.8 6 6.5.6-4.9 4.4 1.4 6.4L12 17l-5.8 3.2 1.4-6.4-4.9-4.4 6.5-.6z" />
                </svg>
                <span>{p.rating.toFixed(1)}</span>
                <span className="sr-only">out of 5</span>
              </span>
            ) : null}
          </div>
          <p className="text-muted-ink truncate text-sm">
            <span className="sr-only">Sold by </span>
            {store}
          </p>
          {sample ? (
            <p className="text-primary mt-1 text-[15px] font-bold">
              Check price <span aria-hidden>↗</span>
              <span className="sr-only"> on {store}</span>
            </p>
          ) : (
            <p className="mt-1 flex items-baseline gap-1.5 text-[15px]">
              <span className="font-bold">{formatINR(p.price)}</span>
              {discount > 0 && (
                <>
                  <s className="text-muted-ink text-sm">
                    <span className="sr-only">was </span>
                    {formatINR(p.mrp!)}
                  </s>
                  <span className="text-sm font-semibold text-[#2F7A4B]">{discount}% off</span>
                </>
              )}
            </p>
          )}
          <span className="sr-only">
            {lowest ? "Lowest price. " : ""}
            {reason ? `${reason}. ` : ""}
            {nearYou ? "Delivers near you. " : ""}Opens in a new tab.
          </span>
        </div>
      </a>

      {/* Save (heart) sits outside the link so it doesn't navigate. */}
      <motion.button
        type="button"
        onClick={() => {
          if (toggleSaved(p)) setBurst((n) => n + 1);
        }}
        whileTap={{ scale: 0.8 }}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${p.title} from saved` : `Save ${p.title}`}
        className="absolute top-2.5 right-2.5 grid h-9 w-9 place-items-center rounded-full"
      >
        <motion.svg
          key={saved ? "on" : "off"}
          initial={{ scale: saved ? 0.4 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 600, damping: 12 }}
          aria-hidden
          viewBox="0 0 24 24"
          className="h-6 w-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]"
          fill={saved ? "#EEA7B0" : "rgba(0,0,0,0.35)"}
          stroke="#fff"
          strokeWidth={2}
        >
          <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
        </motion.svg>
        <AnimatePresence>{burst > 0 && saved && <HeartBurst key={burst} />}</AnimatePresence>
      </motion.button>
      {footer ? <div className="mt-2 px-0.5">{footer}</div> : null}
    </motion.li>
  );
}
