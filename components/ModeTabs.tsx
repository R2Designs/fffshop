"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import type { Mode } from "@/lib/types";

const TABS: { id: Mode; label: string; tint: string }[] = [
  { id: "all", label: "All", tint: "#DCD3F0" },
  { id: "unique", label: "Something Unique", tint: "#F6D6D6" },
  { id: "budget", label: "Budget", tint: "#D5E6D3" },
];

/**
 * Segmented mode switcher. A pastel pill slides between tabs (shared
 * layoutId) and changes colour per mode. Full tab keyboard pattern.
 */
export function ModeTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(TABS[next].id);
  };

  return (
    <div
      role="tablist"
      aria-label="Shopping mode"
      className="bg-soft relative inline-flex shrink-0 rounded-full p-1"
    >
      {TABS.map((t, i) => {
        const active = t.id === mode;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active}
            aria-controls="results"
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
              active ? "text-ink" : "text-muted-ink hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                aria-hidden
                className="absolute inset-0 rounded-full shadow-[0_2px_10px_-2px_rgba(0,0,0,0.15)]"
                initial={false}
                animate={{ backgroundColor: t.tint }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
