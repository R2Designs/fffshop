"use client";

import { motion } from "framer-motion";
import { CATEGORY_BAR, CATEGORY_ICONS } from "@/lib/categories";
import type { Category } from "@/lib/retailers";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Horizontal category rail: pastel icon bubbles with a sliding underline on
 * the active category. Icons bounce on hover.
 */
export function CategoryBar({
  active,
  onSelect,
  delay = 0,
}: {
  active?: Category | null;
  onSelect: (query: string) => void;
  delay?: number;
}) {
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-4 overflow-x-auto px-4">
      <ul className="flex min-w-max justify-start gap-2 sm:justify-center sm:gap-4">
        {CATEGORY_BAR.map((c, i) => {
          const isActive = active === c.id;
          return (
            <motion.li
              key={c.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: delay + i * 0.05, duration: 0.5, ease: EASE }}
            >
              <motion.button
                type="button"
                onClick={() => onSelect(c.query)}
                aria-current={isActive ? "true" : undefined}
                whileHover="hover"
                whileTap={{ scale: 0.94 }}
                className={`group relative flex flex-col items-center gap-1.5 px-3 pt-1 pb-3 text-xs font-semibold transition-colors ${
                  isActive ? "text-ink" : "text-muted-ink hover:text-ink"
                }`}
              >
                <motion.span
                  variants={{ hover: { y: -4, rotate: -6, scale: 1.08 } }}
                  transition={{ type: "spring", stiffness: 400, damping: 12 }}
                  className="grid h-11 w-11 place-items-center rounded-2xl"
                  style={{ background: c.tint }}
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="text-ink h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dangerouslySetInnerHTML={{ __html: CATEGORY_ICONS[c.id] }}
                  />
                </motion.span>
                <span className="whitespace-nowrap">{c.label}</span>
                {isActive ? (
                  <motion.span
                    layoutId="category-underline"
                    className="bg-ink absolute inset-x-3 bottom-0 h-[2px] rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                ) : (
                  <span className="bg-line absolute inset-x-3 bottom-0 h-[2px] scale-x-0 rounded-full transition-transform duration-300 group-hover:scale-x-100" />
                )}
              </motion.button>
            </motion.li>
          );
        })}
      </ul>
    </nav>
  );
}
