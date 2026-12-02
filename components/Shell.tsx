"use client";

import { AnimatePresence, LayoutGroup, motion, useIsPresent } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { clearRecentSearches, defaultMode, recordSearch, useRecentSearches } from "@/lib/taste";
import { Rooftops, Toile } from "./Background";
import { Logo, LogoMark, Wordmark } from "./Logo";
import { isMode, type Mode } from "@/lib/types";
import { ModeTabs } from "./ModeTabs";
import { PincodeChip } from "./PincodeChip";
import { Results } from "./Results";
import { SearchBar } from "./SearchBar";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fade up-and-out used by the landing hero copy (350ms, Vista ease). */
export const heroFade = {
  initial: { opacity: 0, y: -24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
  exit: { opacity: 0, y: -24, transition: { duration: 0.35, ease: EASE } },
};

const SUGGESTIONS = ["Kettle", "Sneakers", "Perfume", "Table lamp", "Headphones", "Linen shirt"];

export function searchHref(q: string, mode = "all") {
  return `/search?q=${encodeURIComponent(q)}&mode=${mode}`;
}

/* ───────────────────────── Landing ───────────────────────── */

function Landing() {
  const router = useRouter();
  // While exiting, step out of the flow so the results don't get pushed down.
  const present = useIsPresent();
  const recent = useRecentSearches();
  // New searches open on the tab that suits this visitor's taste profile.
  const go = (q: string) => router.push(searchHref(q, defaultMode()));

  return (
    <motion.main
      id="main"
      key="landing"
      className={`flex flex-1 flex-col items-center px-4 pt-[14vh] pb-[24vh] sm:pt-[18vh] ${
        present ? "" : "pointer-events-none absolute inset-x-0 top-0"
      }`}
      exit={{ opacity: 1 }}
    >
      <motion.div {...heroFade} className="flex flex-col items-center text-center">
        <Logo size="lg" />
        <h1 className="mt-8 font-serif text-[2.6rem] leading-[1.05] font-medium sm:text-6xl">
          Search for your <em className="font-semibold">product</em>
        </h1>
        <p lang="fr" className="text-ink/85 mt-4 font-serif text-xl italic sm:text-2xl">
          Tout ce que vous désirez, en un regard.
        </p>
        <p className="text-muted-ink mt-1 text-sm">Everything you desire, at a glance.</p>
      </motion.div>

      <div className="mt-10 flex w-full justify-center">
        <SearchBar variant="hero" onSubmit={go} />
      </div>

      <motion.ul
        {...heroFade}
        aria-label="Suggestions"
        className="mt-6 flex max-w-[720px] flex-wrap justify-center gap-2"
      >
        {SUGGESTIONS.map((s, i) => {
          const tint = ["bg-blush", "bg-lavande", "bg-pistache", "bg-bleu-poudre", "bg-beurre", "bg-blush"][
            i
          ];
          return (
            <li key={s}>
              <button
                type="button"
                onClick={() => go(s)}
                className={`${tint} text-ink/90 rounded-full px-4 py-2 text-sm shadow-sm transition-transform duration-300 hover:-translate-y-0.5`}
              >
                {s}
              </button>
            </li>
          );
        })}
      </motion.ul>

      {recent.length > 0 && (
        <motion.div {...heroFade} className="mt-8 flex max-w-[720px] flex-col items-center gap-2">
          <div className="flex items-center gap-3">
            <h2 className="text-ink/85 font-serif text-lg italic">Recent searches</h2>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-muted-ink rounded text-xs underline-offset-2 hover:underline"
            >
              Clear
            </button>
          </div>
          <ul className="flex flex-wrap justify-center gap-2">
            {recent.slice(0, 8).map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => go(s)}
                  className="border-lavande text-ink/90 inline-flex items-center gap-1.5 rounded-full border bg-white/55 px-3.5 py-1.5 text-sm backdrop-blur-md transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="text-muted-ink h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  >
                    <circle cx="12" cy="12" r="8" />
                    <path d="M12 8v4l2.5 2" />
                  </svg>
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <motion.div
        {...heroFade}
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[34vh] sm:h-[40vh]"
      >
        <Rooftops className="h-full opacity-15" />
      </motion.div>
    </motion.main>
  );
}

/* ───────────────────────── Results (header + body) ───────────────────────── */

function ResultsView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const modeParam = params.get("mode");
  const mode: Mode = isMode(modeParam) ? modeParam : "all";
  const present = useIsPresent();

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
      <Toile />
      <header className="bg-creme/55 sticky top-0 z-40 border-b border-white/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3 sm:gap-x-5 sm:px-6">
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0, transition: { delay: 0.15, duration: 0.4, ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <Link href="/" aria-label="Vista home" className="flex items-end gap-1.5 rounded-lg">
              <LogoMark className="h-8 w-6" />
              <Wordmark className="hidden text-2xl leading-none sm:inline" />
            </Link>
          </motion.div>
          <div className="flex min-w-0 flex-1 justify-center xl:justify-start">
            <SearchBar
              variant="header"
              defaultValue={q}
              onSubmit={(nq) => router.push(searchHref(nq, mode))}
            />
          </div>
          <motion.div
            className="flex w-full flex-wrap items-center justify-between gap-2 xl:w-auto xl:justify-end xl:gap-3"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.2, duration: 0.4, ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <ModeTabs mode={mode} onChange={(m) => router.replace(searchHref(q, m), { scroll: false })} />
            <PincodeChip />
          </motion.div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 pt-6 pb-8 sm:px-6 sm:pt-8">
        <h1 className="sr-only">Results for {q}</h1>
        <Results q={q} mode={mode} />
      </main>
    </motion.div>
  );
}

/**
 * Persistent shell for "/" and "/search". Because it lives in a shared layout
 * it stays mounted across navigation, so the search bar's shared layoutId can
 * travel between the hero and the sticky header (and back on browser Back).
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
