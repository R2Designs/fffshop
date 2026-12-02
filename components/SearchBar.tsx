"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CATEGORY_BAR, CATEGORY_ICONS } from "@/lib/categories";
import { normalize } from "@/lib/matching";
import { useRecentSearches } from "@/lib/taste";
import { PincodeChip } from "./PincodeChip";

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring", stiffness: 380, damping: 34 } as const;
const WORDS = ["kettles", "sneakers", "perfume", "table lamps", "headphones", "linen shirts", "handbags"];

/** "Search for <word>" where the word slides up and changes every couple of seconds. */
function RotatingWord({ paused }: { paused: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, [paused]);
  return (
    <span className="relative inline-flex h-[1.4em] overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={WORDS[i]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="text-ink inline-block font-semibold whitespace-nowrap"
        >
          {WORDS[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type Item = {
  kind: "query" | "recent" | "category";
  label: string;
  query: string;
  icon?: string;
  tint?: string;
};

type Props = {
  variant: "hero" | "header";
  defaultValue?: string;
  onSubmit: (q: string) => void;
};

/**
 * Segmented search pill with a rotating pastel ring, a sliding placeholder,
 * and a keyboard-friendly suggestions panel (recent searches + categories).
 * It shares `layoutId="vista-searchbar"` between the home hero and the sticky
 * results header, so it physically morphs between the two positions.
 *
 * Keyboard: "/" focuses, ↑/↓ move through suggestions, Enter searches, Esc closes/clears.
 */
export function SearchBar({ variant, defaultValue = "", onSubmit }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [active, setActive] = useState<"what" | "pin" | null>(null);
  const [cursor, setCursor] = useState(-1);
  const [dismissed, setDismissed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const hero = variant === "hero";
  const recent = useRecentSearches();

  // Keep the header input in sync when the URL query changes (Back/Forward).
  const [lastDefault, setLastDefault] = useState(defaultValue);
  if (defaultValue !== lastDefault) {
    setLastDefault(defaultValue);
    setValue(defaultValue);
  }

  // "/" focuses the bar from anywhere that isn't already a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const items = useMemo<Item[]>(() => {
    const v = normalize(value);
    const cats = CATEGORY_BAR.map((c) => ({
      kind: "category" as const,
      label: c.label,
      query: c.query,
      icon: CATEGORY_ICONS[c.id],
      tint: c.tint,
    }));
    if (!v) {
      return [...recent.slice(0, 4).map((r) => ({ kind: "recent" as const, label: r, query: r })), ...cats];
    }
    const matches = (s: string) =>
      normalize(s).includes(v) || v.split(" ").every((w) => normalize(s).includes(w));
    return [
      { kind: "query" as const, label: value.trim(), query: value.trim() },
      ...recent
        .filter((r) => matches(r) && normalize(r) !== v)
        .slice(0, 3)
        .map((r) => ({ kind: "recent" as const, label: r, query: r })),
      ...cats.filter((c) => matches(c.label) || matches(c.query)).slice(0, 4),
    ];
  }, [value, recent]);

  const open = active === "what" && !dismissed && items.length > 0;
  const activeIndex = cursor >= 0 && cursor < items.length ? cursor : -1;

  const go = (q: string) => {
    const query = q.trim();
    if (!query) {
      inputRef.current?.focus();
      return;
    }
    setValue(query);
    setCursor(-1);
    inputRef.current?.blur();
    onSubmit(query);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setDismissed(false);
      const dir = e.key === "ArrowDown" ? 1 : -1;
      setCursor((c) => {
        const n = items.length;
        if (n === 0) return -1;
        const next = c + dir;
        return next < -1 ? n - 1 : next >= n ? -1 : next;
      });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(open && activeIndex >= 0 ? items[activeIndex].query : value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) setDismissed(true);
      else if (value) setValue("");
      else inputRef.current?.blur();
    }
  };

  const pillActive = active !== null;
  const showLabel = active === "what" || (hero && value.length > 0);
  const recentItems = items.filter((i) => i.kind !== "category");
  const catItems = items.filter((i) => i.kind === "category");
  const indexOf = (it: Item) => items.indexOf(it);

  return (
    <motion.form
      layoutId="vista-searchbar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
      transition={{ layout: { type: "spring", stiffness: 240, damping: 30, mass: 0.9 } }}
      className={`relative isolate w-full rounded-full text-left ${hero ? "max-w-[840px] p-[3px]" : "max-w-[640px] p-[2px]"}`}
    >
      {/* Rotating pastel ring (the form's padding shows it as a border) plus a soft glow. */}
      <span
        aria-hidden
        className={`vista-ring absolute inset-0 -z-10 rounded-full ${pillActive ? "vista-ring-fast" : ""}`}
      />
      <span
        aria-hidden
        className={`vista-ring absolute -z-20 rounded-full blur-xl transition-opacity duration-500 ${
          hero ? "-inset-2" : "-inset-1"
        } ${pillActive ? "vista-ring-fast opacity-90" : hero ? "opacity-70" : "opacity-0"}`}
      />

      <div
        className={`relative flex items-center rounded-full transition-colors duration-300 ${
          pillActive ? "bg-soft" : "bg-white"
        } ${hero ? "p-2" : "p-1.5"}`}
      >
        {/* "What" segment */}
        <label
          className={`relative flex min-w-0 flex-1 cursor-text flex-col justify-center rounded-full ${
            hero ? "px-6 py-2" : "px-4 py-1"
          }`}
        >
          {active === "what" && (
            <motion.span
              layoutId={`seg-highlight-${variant}`}
              className="absolute inset-0 rounded-full bg-white shadow-[0_6px_20px_-4px_rgba(0,0,0,0.18)]"
              transition={SPRING}
            />
          )}
          {hero && (
            <span className="relative text-[11px] font-bold tracking-[0.08em] text-black/70 uppercase">
              What are you looking for?
            </span>
          )}
          <span className="relative flex items-center gap-2">
            {!hero && (
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="text-ink h-4 w-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            )}
            <span className="relative min-w-0 flex-1">
              <input
                ref={inputRef}
                type="search"
                name="q"
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setCursor(-1);
                  setDismissed(false);
                }}
                onFocus={() => {
                  setActive("what");
                  setDismissed(false);
                }}
                onBlur={() => {
                  setActive((a) => (a === "what" ? null : a));
                  setCursor(-1);
                }}
                onKeyDown={onKeyDown}
                aria-label="Search for a product"
                aria-keyshortcuts="/"
                autoComplete="off"
                enterKeyHint="search"
                spellCheck={false}
                className={`text-ink w-full bg-transparent font-medium outline-none [&::-webkit-search-cancel-button]:hidden ${
                  hero ? "text-base sm:text-lg" : "text-sm"
                }`}
                style={{ outline: "none" }}
              />
              {value === "" && (
                <span
                  aria-hidden
                  className={`text-muted-ink pointer-events-none absolute inset-y-0 left-0 flex items-center gap-[0.3em] truncate ${
                    hero ? "text-base sm:text-lg" : "text-sm"
                  }`}
                >
                  Search for <RotatingWord paused={active === "what"} />
                </span>
              )}
            </span>
            <AnimatePresence>
              {value && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.6, rotate: 90 }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setValue("");
                    inputRef.current?.focus();
                  }}
                  className="text-ink grid h-6 w-6 shrink-0 place-items-center rounded-full bg-black/[0.06] hover:bg-black/10"
                  aria-label="Clear search"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="h-3 w-3"
                    stroke="currentColor"
                    strokeWidth={2.8}
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </motion.button>
              )}
            </AnimatePresence>
            {hero && !pillActive && !value && (
              <kbd className="text-muted-ink border-line hidden rounded-md border bg-white px-1.5 py-0.5 font-sans text-xs font-semibold sm:block">
                /
              </kbd>
            )}
          </span>
        </label>

        {/* "Deliver to" segment (desktop; on phones it's a chip outside the pill) */}
        <span aria-hidden className={`bg-line hidden h-8 w-px md:block ${pillActive ? "opacity-0" : ""}`} />
        <div className="relative hidden md:block">
          {active === "pin" && (
            <motion.span
              layoutId={`seg-highlight-${variant}`}
              className="absolute inset-0 rounded-full bg-white shadow-[0_6px_20px_-4px_rgba(0,0,0,0.18)]"
              transition={SPRING}
            />
          )}
          <div className="relative">
            <PincodeChip variant="segment" onOpenChange={(o) => setActive(o ? "pin" : null)} />
          </div>
        </div>

        {/* Black search button: grows a label while the pill is active, with a sheen on hover. */}
        <motion.button
          type="submit"
          layout
          transition={SPRING}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          aria-label="Search"
          className={`group/btn relative ml-1 flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-full bg-[#111] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6)] ${
            hero ? "h-[52px] min-w-[52px] px-4" : "h-9 min-w-9 px-2.5"
          }`}
        >
          <span
            aria-hidden
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full"
          />
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className={`relative ${hero ? "h-5 w-5" : "h-4 w-4"}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <AnimatePresence initial={false}>
            {showLabel && (
              <motion.span
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="relative overflow-hidden pr-1 whitespace-nowrap"
              >
                Search
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      {/* Suggestions */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={`border-line absolute inset-x-0 top-full z-50 mt-3 origin-top overflow-hidden rounded-[28px] border bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.3)] ${
              hero ? "p-4 sm:p-5" : "p-3"
            }`}
          >
            <ul id={listId} role="listbox" aria-label="Suggestions" className="flex flex-col gap-4">
              {recentItems.length > 0 && (
                <li role="presentation">
                  <p className="text-muted-ink px-2 pb-1.5 text-xs font-bold tracking-[0.08em] uppercase">
                    {value ? "Suggestions" : "Recent searches"}
                  </p>
                  <ul role="presentation" className="flex flex-col">
                    {recentItems.map((it) => {
                      const i = indexOf(it);
                      const on = i === activeIndex;
                      return (
                        <li
                          key={`${it.kind}-${it.label}`}
                          id={`${listId}-${i}`}
                          role="option"
                          aria-selected={on}
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setCursor(i)}
                          onClick={() => go(it.query)}
                          className={`flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 transition-colors ${on ? "bg-soft" : ""}`}
                        >
                          <span className="bg-soft text-ink grid h-10 w-10 shrink-0 place-items-center rounded-xl">
                            {it.kind === "recent" ? (
                              <svg
                                aria-hidden
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                              >
                                <circle cx="12" cy="12" r="8" />
                                <path d="M12 8v4l2.5 2" />
                              </svg>
                            ) : (
                              <svg
                                aria-hidden
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.2}
                                strokeLinecap="round"
                              >
                                <circle cx="11" cy="11" r="6.5" />
                                <path d="m16 16 4.5 4.5" />
                              </svg>
                            )}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">
                            {it.kind === "query" ? (
                              <>
                                Search for <strong className="font-bold">“{it.label}”</strong>
                              </>
                            ) : (
                              it.label
                            )}
                          </span>
                          <motion.span
                            aria-hidden
                            animate={{ x: on ? 0 : -6, opacity: on ? 1 : 0 }}
                            className="text-ink pr-1"
                          >
                            →
                          </motion.span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              )}

              {catItems.length > 0 && (
                <li role="presentation">
                  <p className="text-muted-ink px-2 pb-2 text-xs font-bold tracking-[0.08em] uppercase">
                    {value ? "Categories" : "Popular categories"}
                  </p>
                  <ul
                    role="presentation"
                    className={`grid gap-2 ${hero ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
                  >
                    {catItems.map((it, k) => {
                      const i = indexOf(it);
                      const on = i === activeIndex;
                      return (
                        <motion.li
                          key={it.label}
                          id={`${listId}-${i}`}
                          role="option"
                          aria-selected={on}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.03 * k, duration: 0.3, ease: EASE }}
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setCursor(i)}
                          onClick={() => go(it.query)}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-2xl p-2 transition-all ${
                            on ? "bg-soft -translate-y-0.5" : ""
                          }`}
                        >
                          <span
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                            style={{ background: it.tint }}
                          >
                            <svg
                              aria-hidden
                              viewBox="0 0 24 24"
                              className="text-ink h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={1.6}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              dangerouslySetInnerHTML={{ __html: it.icon ?? "" }}
                            />
                          </span>
                          <span className="truncate text-sm font-semibold">{it.label}</span>
                        </motion.li>
                      );
                    })}
                  </ul>
                </li>
              )}
            </ul>
            <p className="text-muted-ink mt-3 hidden items-center gap-3 px-2 text-[11px] sm:flex">
              <span>
                <kbd className="border-line rounded border px-1 font-sans">↑</kbd>{" "}
                <kbd className="border-line rounded border px-1 font-sans">↓</kbd> to move
              </span>
              <span>
                <kbd className="border-line rounded border px-1 font-sans">Enter</kbd> to search
              </span>
              <span>
                <kbd className="border-line rounded border px-1 font-sans">Esc</kbd> to close
              </span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.form>
  );
}
