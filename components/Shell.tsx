"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useIsPresent,
  useScroll,
  useMotionValueEvent,
} from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { queryCategories } from "@/lib/matching";
import type { Pick } from "@/lib/personalize";
import {
  clearRecentSearches,
  clearTaste,
  getClicks,
  recordSearch,
  useRecentSearches,
  useTasteQuery,
} from "@/lib/taste";
import { getLocalWishlist } from "@/lib/wishlist";
import { isMode, type Mode, type Product } from "@/lib/types";
import { AccountButton } from "./AccountButton";
import { CategoryBar } from "./CategoryBar";
import { Logo } from "./Logo";
import { PincodeChip } from "./PincodeChip";
import { ProductGrid } from "./ProductGrid";
import { SavedLink } from "./SavedLink";
import { Results } from "./Results";
import { SearchBar } from "./SearchBar";
import { SkeletonGrid } from "./SkeletonGrid";

const EASE = [0.22, 1, 0.36, 1] as const;

export function searchHref(q: string) {
  return `/search?q=${encodeURIComponent(q)}`;
}

/** New searches start at the top of the page (the shell persists, so Next won't scroll for us). */
function toTop() {
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}

/** Fade up-and-out used by landing-only content during the search transition. */
const leave = { exit: { opacity: 0, y: -24, transition: { duration: 0.35, ease: EASE } } };

/* ───────────────────────── Header ───────────────────────── */

function SiteHeader({ children }: { children?: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 8));

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={`sticky top-0 z-40 bg-white/90 backdrop-blur-xl transition-shadow duration-300 ${
        scrolled ? "shadow-[0_1px_0_#ebebeb,0_8px_24px_-16px_rgba(0,0,0,0.25)]" : "shadow-[0_1px_0_#ebebeb]"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1760px] items-center gap-4 px-4 sm:px-6 lg:h-20 lg:px-10">
        <motion.div layoutId="fffshop-logo" className="shrink-0">
          <Link href="/" aria-label="fffshop home" className="block rounded-xl">
            <Logo size="sm" />
          </Link>
        </motion.div>
        {children}
      </div>
    </motion.header>
  );
}

/* ───────────────────────── Landing ───────────────────────── */

const HEADLINE = ["Everything", "you", "desire,"];
const HEADLINE_ACCENT = ["at", "a", "glance."];

function TrendingShelf({ onSearch }: { onSearch: (q: string) => void }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/trending", { signal: ac.signal })
      .then((r) => r.json())
      .then((d: { products: Product[] }) => setProducts(d.products))
      .catch(() => {
        if (!ac.signal.aborted) setProducts([]);
      });
    return () => ac.abort();
  }, []);

  return (
    <section aria-labelledby="trending" className="mt-12">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 id="trending" className="text-2xl font-bold tracking-tight">
            Trending right now
          </h2>
          <p className="text-muted-ink mt-1 text-sm">
            Hand-picked finds and the best deals across 15 stores.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSearch("perfume")}
          className="text-ink hidden rounded-full text-sm font-semibold underline underline-offset-4 sm:block"
        >
          Explore perfume
        </button>
      </div>
      {products === null ? (
        <SkeletonGrid count={10} heading={false} />
      ) : (
        <ProductGrid products={products} query="trending" priorityFirst />
      )}
    </section>
  );
}

const PICKS_SHOWN = 12;

/**
 * "Picked for you": products chosen from the visitor's local taste summary.
 * Hidden until there is some history (a search, click or heart). It is
 * fetched once per visit, so hearting a card doesn't reshuffle the shelf.
 */
function PicksShelf() {
  const taste = useTasteQuery();
  const hasTaste = new URLSearchParams(taste).has("c");
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [cleared, setCleared] = useState(false);
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current || !hasTaste) return;
    fetched.current = true;
    const ac = new AbortController();
    let done = false;
    fetch(`/api/picks?${taste}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((d: { picks: Pick[] }) => {
        // Skip what's already saved; things already opened go to the back.
        const { items, legacyIds } = getLocalWishlist();
        const saved = new Set([...legacyIds, ...items.map((i) => i.id)]);
        const opened = new Set(getClicks().map((c) => c.productId));
        const fresh = d.picks.filter((p) => !saved.has(p.product.id));
        const ordered = [
          ...fresh.filter((p) => !opened.has(p.product.id)),
          ...fresh.filter((p) => opened.has(p.product.id)),
        ];
        setPicks(ordered.slice(0, PICKS_SHOWN));
      })
      .catch(() => {
        if (!ac.signal.aborted) setPicks([]);
      })
      .finally(() => {
        done = !ac.signal.aborted;
      });
    return () => {
      // Only an unfinished request (e.g. Strict Mode's double effect) is retried.
      if (!done) {
        ac.abort();
        fetched.current = false;
      }
    };
  }, [taste, hasTaste]);

  if (cleared || !hasTaste || (picks !== null && picks.length === 0)) return null;

  return (
    <motion.section
      aria-labelledby="for-you"
      className="mt-12"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 id="for-you" className="text-2xl font-bold tracking-tight">
            Picked for you
          </h2>
          <p className="text-muted-ink mt-1 text-sm">
            Based on what you’ve searched, opened and saved on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            clearTaste();
            setCleared(true);
          }}
          className="text-ink shrink-0 rounded-full text-sm font-semibold underline underline-offset-4"
        >
          Start fresh
        </button>
      </div>
      {picks === null ? (
        <SkeletonGrid count={6} heading={false} />
      ) : (
        <ProductGrid
          products={picks.map((p) => p.product)}
          reasons={new Map(picks.map((p) => [p.product.id, p.reason]))}
          query="for-you"
          layoutScope="pick"
        />
      )}
    </motion.section>
  );
}

function Landing() {
  const router = useRouter();
  const present = useIsPresent();
  const recent = useRecentSearches();
  // New searches open on the tab that suits this visitor's taste profile.
  const go = (q: string) => {
    toTop();
    router.push(searchHref(q));
  };

  return (
    <motion.div
      key="landing"
      className={`flex flex-1 flex-col ${present ? "" : "pointer-events-none absolute inset-x-0 top-0"}`}
      exit={{ opacity: 1 }}
    >
      <SiteHeader>
        <nav aria-label="Site" className="ml-auto flex items-center gap-1 text-sm font-semibold">
          <Link href="/about" className="hover:bg-soft rounded-full px-4 py-2.5">
            About
          </Link>
          <Link href="/privacy" className="hover:bg-soft hidden rounded-full px-4 py-2.5 sm:block">
            Privacy
          </Link>
          <SavedLink />
          <div className="ml-1">
            <AccountButton />
          </div>
        </nav>
      </SiteHeader>

      <main id="main" className="mx-auto w-full max-w-[1760px] flex-1 px-4 sm:px-6 lg:px-10">
        {/* Hero */}
        <section className="relative isolate z-10 mt-4 rounded-[32px] px-4 pt-14 pb-12 text-center sm:mt-6 sm:pt-20 sm:pb-16">
          {/* Backdrop lives in its own clipped layer so the search suggestions can overflow the hero. */}
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-[32px]">
            <motion.div
              className="fffshop-gradient absolute inset-0 opacity-70"
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 0.7, scale: 1 }}
              {...leave}
              transition={{ duration: 1.2, ease: EASE }}
            />
            <div className="absolute inset-0">
              <span className="fffshop-orb bg-blush top-[-60px] left-[8%] h-56 w-56" />
              <span
                className="fffshop-orb bg-lavande top-[30%] right-[6%] h-64 w-64"
                style={{ animationDelay: "-4s" }}
              />
              <span
                className="fffshop-orb bg-beurre bottom-[-80px] left-[40%] h-56 w-72"
                style={{ animationDelay: "-8s" }}
              />
            </div>
          </div>

          <motion.h1
            {...leave}
            className="font-display mx-auto max-w-4xl text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.04em] sm:text-6xl lg:text-7xl"
          >
            {HEADLINE.map((w, i) => (
              <motion.span
                key={w}
                className="mr-[0.22em] inline-block"
                initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.7, ease: EASE }}
              >
                {w}
              </motion.span>
            ))}
            <br className="hidden sm:block" />
            <span className="relative isolate inline-block">
              {/* Pastel highlighter that swipes in under the accent words. */}
              <motion.span
                aria-hidden
                className="absolute inset-x-[-0.08em] bottom-[0.06em] -z-10 h-[0.36em] origin-left rounded-full bg-gradient-to-r from-[#F6D6D6] via-[#DCD3F0] to-[#CFE1F2]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.85, duration: 0.8, ease: EASE }}
              />
              {HEADLINE_ACCENT.map((w, i) => (
                <motion.span
                  key={w}
                  className={`inline-block ${i < HEADLINE_ACCENT.length - 1 ? "mr-[0.22em]" : ""}`}
                  initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.35 + i * 0.08, duration: 0.7, ease: EASE }}
                >
                  {w}
                </motion.span>
              ))}
            </span>
          </motion.h1>
          <motion.p
            {...leave}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6, ease: EASE }}
            className="text-ink/75 mx-auto mt-5 max-w-xl text-base sm:text-lg"
          >
            One search across India’s favourite stores, from luxury boutiques to 10-minute delivery.
          </motion.p>

          <motion.div
            className="relative z-30 mt-9 flex justify-center"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.7, type: "spring", stiffness: 200, damping: 22 }}
          >
            <SearchBar variant="hero" onSubmit={go} />
          </motion.div>
          <div className="mt-4 flex justify-center md:hidden">
            <PincodeChip />
          </div>

          <AnimatePresence>
            {recent.length > 0 && (
              <motion.div
                {...leave}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9, duration: 0.5 }}
                className="mt-6 flex flex-wrap items-center justify-center gap-2"
              >
                <span className="text-ink/70 text-sm font-semibold">Recent:</span>
                {recent.slice(0, 6).map((s) => (
                  <motion.button
                    key={s}
                    type="button"
                    onClick={() => go(s)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className="rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-medium shadow-sm backdrop-blur"
                  >
                    {s}
                  </motion.button>
                ))}
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-ink/70 rounded-full px-2 text-xs font-semibold underline underline-offset-2"
                >
                  Clear
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <motion.div {...leave} className="mt-8">
          <CategoryBar onSelect={go} delay={0.8} />
        </motion.div>

        <motion.div {...leave}>
          <PicksShelf />
        </motion.div>

        <motion.div {...leave}>
          <TrendingShelf onSearch={go} />
        </motion.div>
      </main>
    </motion.div>
  );
}

/* ───────────────────────── Results ───────────────────────── */

function ResultsView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const modeParam = params.get("mode");
  const mode: Mode = isMode(modeParam) ? modeParam : "all";
  const present = useIsPresent();
  const activeCategory = [...queryCategories(q)][0] ?? null;
  const newSearch = (nq: string) => {
    toTop();
    router.push(searchHref(nq));
  };

  // Remember every query that reaches the results page (typed, chip or shared link).
  useEffect(() => {
    if (q) recordSearch(q);
  }, [q]);

  return (
    <motion.div
      key="results"
      className={`flex flex-1 flex-col ${present ? "" : "pointer-events-none absolute inset-x-0 top-0"}`}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      <SiteHeader>
        <div className="flex min-w-0 flex-1 justify-center">
          <SearchBar variant="header" defaultValue={q} onSubmit={newSearch} />
        </div>
        <div className="flex shrink-0 items-center justify-end gap-1">
          <SavedLink />
          <AccountButton />
        </div>
      </SiteHeader>

      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4, ease: EASE }}
        className="mx-auto w-full max-w-[1760px] px-4 pt-4 sm:px-6 lg:px-10"
      >
        <CategoryBar active={activeCategory} onSelect={newSearch} />
      </motion.div>

      <main id="main" className="mx-auto w-full max-w-[1760px] flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.45, ease: EASE }}
          className="mb-8 flex flex-wrap items-center justify-between gap-3"
        >
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Results for “{q}”</h1>
          <div className="md:hidden">
            <PincodeChip />
          </div>
        </motion.div>
        <Results q={q} mode={mode} />
      </main>
    </motion.div>
  );
}

/**
 * Persistent shell for "/" and "/search". It lives in a shared layout and
 * stays mounted across navigation, so the search pill's shared layoutId can
 * morph between the hero and the sticky header (and back on browser Back).
 */
export function Shell() {
  const pathname = usePathname();
  const isSearch = pathname.startsWith("/search");

  return (
    <LayoutGroup>
      <AnimatePresence initial={false}>
        {isSearch ? (
          <Suspense key="results" fallback={null}>
            <ResultsView />
          </Suspense>
        ) : (
          <Landing key="landing" />
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}
