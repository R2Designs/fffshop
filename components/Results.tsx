"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { tasteToParams } from "@/lib/personalize";
import { usePincode } from "@/lib/pincode";
import { buildTaste } from "@/lib/taste";
import type { Mode, PagedSection, SearchResponse } from "@/lib/types";
import { EmptyState, ErrorState } from "./EmptyState";
import { ProductGrid } from "./ProductGrid";
import { SkeletonGrid } from "./SkeletonGrid";
import { StoreSearchLinks } from "./StoreSearchLinks";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The last section on the page loads its next page on its own as you scroll,
 * this many times per search. After that it shows a button, so the footer stays
 * reachable. Sections above it always use the button.
 */
const MAX_AUTO_LOADS = 3;

type Loaded = {
  key: string;
  query: string;
  sections: PagedSection[];
  total: number;
  /** Taste params the first page was ranked with; later pages reuse them so the order stays consistent. */
  taste: Record<string, string>;
};

type State = { key: string; query: string; status: "error" } | ({ status: "ok" } & Loaded);

/** Per-search paging status: which sections are loading or failed, and auto-loads used. */
type Paging = { key: string; busy: Record<string, "loading" | "error">; autoLoads: number };

/**
 * Append a page onto its section. Products already shown are skipped, in case
 * the result set shifted between requests (another server instance, a live
 * provider returning fresh data).
 */
function appendPage(sections: PagedSection[], id: string, page: PagedSection | undefined): PagedSection[] {
  return sections.map((s) => {
    if (s.id !== id) return s;
    if (!page) return { ...s, nextCursor: null };
    const seen = new Set(s.products.map((p) => p.id));
    return {
      ...s,
      products: [...s.products, ...page.products.filter((p) => !seen.has(p.id))],
      total: page.total,
      nextCursor: page.nextCursor,
    };
  });
}

function apiUrl(q: string, mode: Mode, pin: string | null, taste: Record<string, string>, cursor?: string) {
  const p = new URLSearchParams({ q, mode, ...taste });
  if (pin) p.set("pin", pin);
  if (cursor) p.set("cursor", cursor);
  return `/api/search?${p}`;
}

/** Calls `onVisible` when the sentinel comes within ~a screen of the viewport. */
function AutoLoad({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Re-created whenever onVisible changes (after every page), so a sentinel
    // that is still on screen after a short page fires again.
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && onVisible(), {
      rootMargin: "0px 0px 800px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [onVisible]);
  return <div ref={ref} aria-hidden className="h-px" />;
}

/** What sits under a section that has more to show: skeletons, a retry, or "Show more". */
function SectionMore({
  section,
  status,
  auto,
  onMore,
  onAuto,
}: {
  section: PagedSection;
  status: "loading" | "error" | undefined;
  auto: boolean;
  onMore: () => void;
  onAuto: () => void;
}) {
  if (!section.nextCursor) return null;
  const remaining = section.total - section.products.length;
  if (status === "loading") {
    return (
      <div className="mt-8">
        <SkeletonGrid count={Math.max(1, Math.min(remaining, 6))} heading={false} />
      </div>
    );
  }
  if (auto && status !== "error") return <AutoLoad onVisible={onAuto} />;
  return (
    <div className="mt-8 flex flex-col items-center gap-2">
      {status === "error" && (
        <p role="alert" className="text-muted-ink text-sm">
          Couldn&apos;t load more. Check your connection and try again.
        </p>
      )}
      <motion.button
        type="button"
        onClick={onMore}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        className="border-ink rounded-xl border px-6 py-3 text-sm font-semibold"
      >
        {status === "error" ? "Try again" : `Show more ${section.title.toLowerCase()}`}
      </motion.button>
      <p className="text-muted-ink text-xs">
        Showing {section.products.length} of {section.total}
      </p>
    </div>
  );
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
  const [pagingState, setPaging] = useState<Paging>({ key, busy: {}, autoLoads: 0 });
  // Paging state from a previous search does not apply to this one.
  const paging = pagingState.key === key ? pagingState : { key, busy: {}, autoLoads: 0 };
  const inflight = useRef(new Map<string, AbortController>());

  // Loading is derived: the last result belongs to a different key (no sync setState in effects).
  const loading = !state || state.key !== key;
  // Same query, different mode/pincode: keep showing the old cards while we fetch.
  const reshuffling = loading && state?.status === "ok" && state.query === q;

  useEffect(() => {
    if (!q) return;
    const ac = new AbortController();
    // Results lean towards this visitor's taste (summary only; history stays on the device).
    const taste = tasteToParams(buildTaste());
    fetch(apiUrl(q, mode, pin, taste), { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SearchResponse;
        setState({ key, query: q, status: "ok", sections: data.sections, total: data.total, taste });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        console.warn("[goshopp] search failed", err);
        setState({ key, query: q, status: "error" });
      });
    return () => ac.abort();
    // `retry` re-runs the same request.
  }, [key, q, mode, pin, retry]);

  // A new search cancels any "load more" still in flight for the old one.
  useEffect(() => {
    const pending = inflight.current;
    return () => {
      pending.forEach((ac) => ac.abort());
      pending.clear();
    };
  }, [key]);

  const loadMore = useCallback(
    async (id: string, auto = false) => {
      if (!state || state.status !== "ok" || state.key !== key) return;
      const section = state.sections.find((s) => s.id === id);
      if (!section?.nextCursor || inflight.current.has(id)) return;
      const ac = new AbortController();
      inflight.current.set(id, ac);
      const setBusy = (status: "loading" | "error" | null, countAuto = false) =>
        setPaging((p) => {
          const cur = p.key === key ? p : { key, busy: {}, autoLoads: 0 };
          const busy = { ...cur.busy };
          if (status) busy[id] = status;
          else delete busy[id];
          return { key, busy, autoLoads: cur.autoLoads + (countAuto ? 1 : 0) };
        });
      setBusy("loading", auto);
      try {
        const res = await fetch(apiUrl(q, mode, pin, state.taste, section.nextCursor), { signal: ac.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as SearchResponse;
        setState((s) =>
          s && s.status === "ok" && s.key === key
            ? {
                ...s,
                sections: appendPage(
                  s.sections,
                  id,
                  data.sections.find((x) => x.id === id),
                ),
              }
            : s,
        );
        setBusy(null);
      } catch (err) {
        if (ac.signal.aborted) return;
        console.warn("[goshopp] load more failed", err);
        setBusy("error");
      } finally {
        if (inflight.current.get(id) === ac) inflight.current.delete(id);
      }
    },
    [state, key, q, mode, pin],
  );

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
    body = (
      <>
        <StoreSearchLinks query={q} className="mb-10" />
        <EmptyState query={q} />
      </>
    );
  } else if (state?.status === "ok") {
    bodyKey = `ok-${state.query}`;
    body = (
      <div className={`space-y-14 transition-opacity duration-300 ${reshuffling ? "opacity-60" : ""}`}>
        <StoreSearchLinks query={q} />
        {state.sections.map((s, i) => (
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
              <span className="text-muted-ink text-sm">{s.total} items</span>
            </div>
            <ProductGrid
              products={s.products}
              query={q}
              markLowest={mode === "budget" && s.id === "budget"}
              hasPincode={Boolean(pin)}
              priorityFirst={s === state.sections[0]}
            />
            {!reshuffling && (
              <SectionMore
                section={s}
                status={paging.busy[s.id]}
                auto={i === state.sections.length - 1 && paging.autoLoads < MAX_AUTO_LOADS}
                onMore={() => loadMore(s.id)}
                onAuto={() => loadMore(s.id, true)}
              />
            )}
          </motion.section>
        ))}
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
