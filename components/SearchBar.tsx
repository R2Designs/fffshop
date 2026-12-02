"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { PincodeChip } from "./PincodeChip";

const PROMPTS = [
  "a red kettle…",
  "a linen shirt…",
  "a perfume that feels like Paris…",
  "a pastel table lamp…",
  "noise-cancelling headphones…",
];

/** Typewriter that cycles through PROMPTS. Static rotation under reduced motion. */
function useTypewriter(active: boolean) {
  const reduce = useReducedMotion();
  const [text, setText] = useState("");

  useEffect(() => {
    if (!active) return;
    let prompt = 0;
    let chars = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    if (reduce) {
      const first = setTimeout(() => setText(PROMPTS[0]), 0);
      const id = setInterval(() => {
        prompt = (prompt + 1) % PROMPTS.length;
        setText(PROMPTS[prompt]);
      }, 3200);
      return () => {
        clearTimeout(first);
        clearInterval(id);
      };
    }

    const tick = () => {
      const full = PROMPTS[prompt];
      if (!deleting) {
        chars++;
        setText(full.slice(0, chars));
        if (chars === full.length) {
          deleting = true;
          timer = setTimeout(tick, 1800);
          return;
        }
        timer = setTimeout(tick, 70);
      } else {
        chars--;
        setText(full.slice(0, chars));
        if (chars === 0) {
          deleting = false;
          prompt = (prompt + 1) % PROMPTS.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 32);
      }
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [active, reduce]);

  return text;
}

type Props = {
  variant: "hero" | "header";
  defaultValue?: string;
  onSubmit: (q: string) => void;
};

const SPRING = { type: "spring", stiffness: 380, damping: 34 } as const;

/**
 * Segmented search pill ("What" | "Deliver to" | search button).
 * It shares `layoutId="vista-searchbar"` between the home hero and the sticky
 * results header, so it physically morphs between the two positions.
 * The focused segment lifts onto a white card that slides between segments.
 *
 * Keyboard: "/" focuses, Enter submits, Esc clears.
 */
export function SearchBar({ variant, defaultValue = "", onSubmit }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [active, setActive] = useState<"what" | "pin" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hero = variant === "hero";
  const placeholder = useTypewriter(value === "" && active !== "what");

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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    if (!q) {
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    onSubmit(q);
  };

  const expanded = hero || active !== null;
  const showLabel = active === "what" || (hero && value.length > 0);

  return (
    <motion.form
      layoutId="vista-searchbar"
      role="search"
      onSubmit={submit}
      transition={{ layout: { type: "spring", stiffness: 240, damping: 30, mass: 0.9 } }}
      className={`border-line relative flex w-full items-center rounded-full border text-left transition-[background-color,box-shadow] duration-300 ${
        hero ? "max-w-[820px] p-2" : "max-w-[620px] p-1.5"
      } ${
        active
          ? "bg-soft shadow-[0_10px_40px_-10px_rgba(0,0,0,0.22)]"
          : "bg-white shadow-[0_3px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.16)]"
      }`}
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
        {hero && <span className="relative text-xs font-semibold">What are you looking for?</span>}
        <span className="relative flex items-center gap-2">
          {!hero && (
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="text-muted-ink h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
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
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onFocus={() => setActive("what")}
              onBlur={() => setActive((a) => (a === "what" ? null : a))}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  if (value) setValue("");
                  else inputRef.current?.blur();
                }
              }}
              aria-label="Search for a product"
              aria-keyshortcuts="/"
              autoComplete="off"
              enterKeyHint="search"
              spellCheck={false}
              className={`text-ink w-full bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden ${
                hero ? "text-[15px] sm:text-base" : "text-sm font-medium"
              }`}
              style={{ outline: "none" }}
            />
            {value === "" && (
              <span
                aria-hidden
                className={`text-muted-ink pointer-events-none absolute inset-y-0 left-0 flex items-center truncate ${
                  hero ? "text-[15px] sm:text-base" : "text-sm"
                }`}
              >
                {active === "what" ? "Try “kettle” or “perfume”" : placeholder || "\u00a0"}
                {active !== "what" && (
                  <span className="bg-rose-deep ml-px inline-block h-[1.1em] w-[1.5px] animate-pulse" />
                )}
              </span>
            )}
          </span>
          <AnimatePresence>
            {value && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setValue("");
                  inputRef.current?.focus();
                }}
                className="bg-soft text-ink grid h-6 w-6 shrink-0 place-items-center rounded-full"
                aria-label="Clear search"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="h-3 w-3"
                  stroke="currentColor"
                  strokeWidth={2.6}
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>
        </span>
      </label>

      {/* "Deliver to" segment (desktop; on phones it's a chip under the header) */}
      <span aria-hidden className={`bg-line hidden h-8 w-px md:block ${active ? "opacity-0" : ""}`} />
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

      {/* Search button: grows a label while the pill is active */}
      <motion.button
        type="submit"
        layout
        transition={SPRING}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        aria-label="Search"
        className={`vista-button text-ink ml-1 flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold shadow-[0_6px_18px_-6px_rgba(217,112,127,0.6)] ${
          hero ? "h-12 min-w-12 px-3.5" : "h-9 min-w-9 px-2.5"
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className={hero ? "h-5 w-5" : "h-4 w-4"}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <AnimatePresence initial={false}>
          {expanded && showLabel && (
            <motion.span
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden pr-1 whitespace-nowrap"
            >
              Search
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.form>
  );
}
