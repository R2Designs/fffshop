"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const PROMPTS = [
  "a red kettle…",
  "a linen shirt…",
  "a perfume that feels like Paris…",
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

/**
 * The hero search bar. It shares `layoutId="vista-searchbar"` between the
 * landing hero and the sticky results header, so Framer Motion physically
 * moves it between the two positions.
 *
 * Keyboard: "/" focuses, Enter submits, Esc clears.
 */
export function SearchBar({ variant, defaultValue = "", onSubmit }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hero = variant === "hero";
  const placeholder = useTypewriter(value === "");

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

  return (
    <motion.form
      layoutId="vista-searchbar"
      role="search"
      onSubmit={submit}
      transition={{
        layout: { type: "spring", stiffness: 260, damping: 32, mass: 0.9 },
        backgroundPosition: { duration: 3, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" },
      }}
      className={`relative w-full rounded-full p-px ${hero ? "max-w-[720px]" : "max-w-[640px]"}`}
      style={{
        background: focused
          ? "linear-gradient(90deg, var(--blush), var(--lavande), var(--blush))"
          : "var(--lavande)",
        backgroundSize: "200% 100%",
        boxShadow: focused
          ? "0 0 0 6px rgba(246,214,214,0.45), 0 18px 60px -12px rgba(232,169,169,0.65), 0 8px 30px -10px rgba(220,211,240,0.9)"
          : hero
            ? "0 14px 48px -16px rgba(232,169,169,0.55), 0 6px 24px -12px rgba(207,225,242,0.9)"
            : "0 8px 28px -14px rgba(232,169,169,0.5)",
        transition: "box-shadow 400ms var(--ease-vista)",
      }}
      animate={focused ? { backgroundPosition: ["0% 0%", "100% 0%"] } : { backgroundPosition: "0% 0%" }}
    >
      <div
        className={`relative flex items-center rounded-full bg-white/60 backdrop-blur-xl ${
          hero ? "h-[68px] pr-2 pl-6" : "h-12 pr-1.5 pl-4 sm:h-14"
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className={`text-muted-ink shrink-0 ${hero ? "h-6 w-6" : "h-5 w-5"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>

        <div className="relative mx-3 min-w-0 flex-1">
          <input
            ref={inputRef}
            type="search"
            name="q"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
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
              hero ? "text-lg sm:text-xl" : "text-base"
            }`}
            style={{ boxShadow: "none", outline: "none" }}
          />
          {value === "" && (
            <span
              aria-hidden
              className={`text-muted-ink pointer-events-none absolute inset-y-0 left-0 flex items-center truncate ${
                hero ? "text-lg sm:text-xl" : "text-base"
              }`}
            >
              {placeholder}
              <span className="bg-muted ml-px inline-block h-[1.1em] w-px animate-pulse" />
            </span>
          )}
        </div>

        {!hero && value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="text-muted-ink hover:text-ink mr-1 rounded-full p-2"
            aria-label="Clear search"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth={1.8}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}

        <motion.button
          type="submit"
          aria-label="Search"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className={`bg-rose text-ink grid shrink-0 place-items-center rounded-full shadow-[0_6px_18px_-6px_rgba(232,169,169,0.9)] ${
            hero ? "h-[52px] w-[52px]" : "h-9 w-9 sm:h-10 sm:w-10"
          }`}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className={hero ? "h-6 w-6" : "h-5 w-5"}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </motion.button>
      </div>
    </motion.form>
  );
}
