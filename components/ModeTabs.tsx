"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import type { Mode } from "@/lib/types";

const TABS: { id: Mode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unique", label: "Something Unique" },
  { id: "budget", label: "Budget" },
];

/**
 * Segmented switcher styled like a café awning: the active pill has thin
 * pastel stripes and slides between tabs via a shared layoutId.
 * Full tab keyboard pattern: arrows/Home/End move and activate.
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
      className="border-lavande relative inline-flex shrink-0 rounded-full border bg-white/55 p-1 backdrop-blur-md"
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
            className={`relative rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
              active ? "text-ink font-semibold" : "text-muted-ink hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                aria-hidden
                className="vista-awning border-rose/60 absolute inset-0 rounded-full border shadow-[0_4px_14px_-6px_rgba(232,169,169,0.8)]"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
