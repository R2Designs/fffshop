"use client";

import { motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Bell on a saved item: turns email price-drop alerts on or off.
 * Alerts compare against the price when the item was saved; the daily check
 * emails when it falls by 5% or more (see lib/priceAlerts/rules.ts).
 *
 * Shares one GET /api/alerts per page between every bell.
 */

type State = { status: "loading" | "ready" | "signed-out" | "error"; ids: Set<string> };

let state: State = { status: "loading", ids: new Set() };
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function load(): Promise<void> {
  inflight ??= fetch("/api/alerts", { cache: "no-store" })
    .then(async (res) => {
      if (res.status === 401) return set({ status: "signed-out", ids: new Set() });
      if (!res.ok) throw new Error(String(res.status));
      const { watches } = (await res.json()) as { watches: { productId: string }[] };
      set({ status: "ready", ids: new Set(watches.map((w) => w.productId)) });
    })
    .catch(() => set({ status: "error", ids: new Set() }));
  return inflight;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: State = { status: "loading", ids: new Set() };

export function PriceAlertToggle({ productId, title }: { productId: string; title: string }) {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  const [busy, setBusy] = useState(false);
  const on = s.ids.has(productId);

  useEffect(() => {
    void load();
  }, []);

  async function toggle() {
    if (busy || s.status !== "ready") return;
    setBusy(true);
    const ids = new Set(state.ids);
    if (on) ids.delete(productId);
    else ids.add(productId);
    const prev = state;
    set({ ...state, ids }); // optimistic
    try {
      const res = on
        ? await fetch(`/api/alerts?productId=${encodeURIComponent(productId)}`, { method: "DELETE" })
        : await fetch("/api/alerts", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
      if (res.status === 401) set({ status: "signed-out", ids: new Set() });
      // 409: the save hasn't reached the account yet; revert and let them retry.
      else if (!res.ok) set(prev);
    } catch {
      set(prev);
    } finally {
      setBusy(false);
    }
  }

  // Alerts need an account; signed-out visitors (or sites without accounts) see nothing.
  if (s.status === "signed-out" || s.status === "error") return null;

  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.92 }}
      disabled={s.status !== "ready" || busy}
      aria-pressed={on}
      aria-label={on ? `Stop price alerts for ${title}` : `Email me when ${title} gets cheaper`}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
        on ? "bg-beurre text-ink" : "border-line text-ink hover:bg-soft border"
      }`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5"
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
      >
        <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" strokeLinejoin="round" />
        <path d="M10 20.5a2 2 0 0 0 4 0" strokeLinecap="round" />
      </svg>
      {on ? "Alert on" : "Price alert"}
    </motion.button>
  );
}
