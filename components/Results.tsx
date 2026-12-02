"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { usePincode } from "@/lib/pincode";
import type { Mode, ResultSection, SearchResponse } from "@/lib/types";
import { EmptyState, ErrorState } from "./EmptyState";
import { ProductGrid } from "./ProductGrid";
import { SkeletonGrid } from "./SkeletonGrid";

type Loaded = {
  key: string;
  sections: ResultSection[];
  total: number;
  hasMore: boolean;
  page: number;
};

type State = { key: string; status: "error" } | ({ status: "ok" } & Loaded);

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

function apiUrl(q: string, mode: Mode, page: number, pin: string | null) {
  const p = new URLSearchParams({ q, mode, page: String(page) });
  if (pin) p.set("pin", pin);
  return `/api/search?${p}`;
}

/** Fetches and renders results for (q, mode, pincode), with paging and states. */
export function Results({ q, mode }: { q: string; mode: Mode }) {
  const pin = usePincode();
  const key = `${q}|${mode}|${pin ?? ""}`;
  const [state, setState] = useState<State | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  // Loading is derived: the last result belongs to a different key (no sync setState in effects).
  const loading = !state || state.key !== key;

  useEffect(() => {
    if (!q) return;
    const ac = new AbortController();
    fetch(apiUrl(q, mode, 1, pin), { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SearchResponse;
        setState({
          key,
          status: "ok",
          sections: data.sections,
          total: data.total,
          hasMore: data.hasMore,
          page: 1,
        });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        console.warn("[vista] search failed", err);
        setState({ key, status: "error" });
      });
    return () => ac.abort();
    // `retry` re-runs the same request.
  }, [key, q, mode, pin, retry]);

  const showMore = useCallback(async () => {
    if (!state || state.status !== "ok" || !state.hasMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(apiUrl(q, mode, state.page + 1, pin));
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
      console.warn("[vista] show more failed", err);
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

  return (
    <section id="results" role="tabpanel" aria-labelledby={`tab-${mode}`} aria-busy={loading}>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SkeletonGrid />
          </motion.div>
        ) : state?.status === "error" ? (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ErrorState onRetry={() => setRetry((n) => n + 1)} />
          </motion.div>
        ) : state && state.total === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <EmptyState query={q} />
          </motion.div>
        ) : state ? (
          <motion.div
            key={`ok-${key}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-12"
          >
            {state.sections.map((s, si) => (
              <div key={s.id}>
                <div className="mb-5 flex items-baseline justify-between gap-4">
                  <h2 className="font-serif text-3xl font-medium italic sm:text-4xl">{s.title}</h2>
                  <span className="text-muted-ink hidden text-sm sm:inline">{s.products.length} shown</span>
                </div>
                <ProductGrid
                  products={s.products}
                  query={q}
                  hero={si === 0}
                  markLowest={mode === "budget" && si === 0}
                  hasPincode={Boolean(pin)}
                />
              </div>
            ))}

            {state.hasMore && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={showMore}
                  disabled={loadingMore}
                  className="border-lavande rounded-full border bg-white/60 px-6 py-2.5 text-sm font-medium backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white disabled:opacity-60"
                >
                  {loadingMore ? "Bringing more…" : "Show more"}
                </button>
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
