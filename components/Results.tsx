"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { tasteToParams } from "@/lib/personalize";
import { usePincode } from "@/lib/pincode";
import { buildTaste } from "@/lib/taste";
import type { Mode, ResultSection, SearchResponse } from "@/lib/types";
import { EmptyState, ErrorState } from "./EmptyState";
import { ProductGrid } from "./ProductGrid";
import { SkeletonGrid } from "./SkeletonGrid";

const EASE = [0.22, 1, 0.36, 1] as const;

type Loaded = {
  key: string;
  query: string;
  sections: ResultSection[];
  total: number;
  hasMore: boolean;
  page: number;
  /** Taste params page 1 was ranked with; later pages reuse them so the order stays consistent. */
  taste: Record<string, string>;
};

type State = { key: string; query: string; status: "error" } | ({ status: "ok" } & Loaded);

/** Append page N's sections onto what we have, merging sections that continue. */
function mergeSections(prev: ResultSection[], next: ResultSection[]): ResultSection[] {
  const out = prev.map((s) => ({ ...s, products: [...s.products] }));
  for (const s of next) {
    const existing = out.find((o) => o.id === s.id);
    if (existing) existing.products.push(...s.products);
    else out.push(s);
  }
  return out;
}

function apiUrl(q: string, mode: Mode, page: number, pin: string | null, taste: Record<string, string>) {
  const p = new URLSearchParams({ q, mode, page: String(page), ...taste });
  if (pin) p.set("pin", pin);
  return `/api/search?${p}`;
}

/**
 * Fetches and renders results for (q, mode, pincode), with paging and states.
 * When only the mode changes, the current cards stay on screen and glide into
 * their new order (shared layout ids) instead of flashing a skeleton.
 */
export function Results({ q, mode }: { q: string; mode: Mode }) {
  const pin = usePincode();
  const key = `${q}|${mode}|${pin ?? ""}`;
  const [state, setState] = useState<State | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  // Loading is derived: the last result belongs to a different key (no sync setState in effects).
  const loading = !state || state.key !== key;
  // Same query, different mode/pincode: keep showing the old cards while we fetch.
  const reshuffling = loading && state?.status === "ok" && state.query === q;

  useEffect(() => {
    if (!q) return;
    const ac = new AbortController();
    // Results lean towards this visitor's taste (summary only; history stays on the device).
    const taste = tasteToParams(buildTaste());
    fetch(apiUrl(q, mode, 1, pin, taste), { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SearchResponse;
        setState({
          key,
          query: q,
          status: "ok",
          sections: data.sections,
          total: data.total,
          hasMore: data.hasMore,
          page: 1,
          taste,
        });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        console.warn("[fffshop] search failed", err);
        setState({ key, query: q, status: "error" });
      });
    return () => ac.abort();
    // `retry` re-runs the same request.
  }, [key, q, mode, pin, retry]);

  const showMore = useCallback(async () => {
    if (!state || state.status !== "ok" || !state.hasMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(apiUrl(q, mode, state.page + 1, pin, state.taste));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as SearchResponse;
      setState((s) =>
        s && s.status === "ok" && s.key === key
          ? {
              ...s,
              sections: mergeSections(s.sections, data.sections),
              hasMore: data.hasMore,
              page: data.page,
            }
          : s,
      );
    } catch (err) {
      console.warn("[fffshop] show more failed", err);
    } finally {
      setLoadingMore(false);
    }
  }, [state, q, mode, pin, key]);

  const shown = state?.status === "ok" ? state.sections.reduce((n, s) => n + s.products.length, 0) : 0;
  const announcement = loading
    ? `Searching for ${q}…`
    : state?.status === "error"
      ? "Search failed."
      : state && state.status === "ok"
        ? state.total === 0
          ? `No results for ${q}.`
          : `Showing ${shown} of ${state.total} results for ${q}.`
        : "";

  let body: React.ReactNode;
  let bodyKey: string;
  if (loading && !reshuffling) {
    bodyKey = "loading";
    body = <SkeletonGrid />;
  } else if (state?.status === "error") {
    bodyKey = "error";
    body = <ErrorState onRetry={() => setRetry((n) => n + 1)} />;
  } else if (state?.status === "ok" && state.total === 0) {
    bodyKey = "empty";
    body = <EmptyState query={q} />;
  } else if (state?.status === "ok") {
    bodyKey = `ok-${state.query}`;
    body = (
      <div className={`space-y-14 transition-opacity duration-300 ${reshuffling ? "opacity-60" : ""}`}>
        {state.sections.map((s) => (
          <motion.section
            key={s.id}
            layout="position"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            aria-labelledby={`sec-${s.id}`}
          >
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <h2 id={`sec-${s.id}`} className="text-xl font-bold tracking-tight sm:text-[22px]">
                {s.title}
              </h2>
              <span className="text-muted-ink text-sm">{s.products.length} items</span>
            </div>
            <ProductGrid
              products={s.products}
              query={q}
              markLowest={mode === "budget" && s.id === "budget"}
              hasPincode={Boolean(pin)}
              priorityFirst={s === state.sections[0]}
            />
          </motion.section>
        ))}

        {state.hasMore && (
          <div className="flex justify-center">
            <motion.button
              type="button"
              onClick={showMore}
              disabled={loadingMore}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="border-ink rounded-xl border px-6 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {loadingMore ? "Loading more…" : "Show more"}
            </motion.button>
          </div>
        )}
      </div>
    );
  } else {
    bodyKey = "none";
    body = null;
  }

  return (
    <section id="results" aria-label="Search results" aria-busy={loading}>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={bodyKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {body}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
