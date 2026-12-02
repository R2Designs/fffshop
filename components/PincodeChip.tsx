"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { clearPincode, isValidPincode, setPincode, usePincode } from "@/lib/pincode";

/**
 * "Deliver to" chip. Location is strictly opt-in: geolocation is requested only
 * when the user taps "Use my location", never on page load.
 */
export function PincodeChip() {
  const pincode = usePincode();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const panelId = useId();
  const chipRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = (restoreFocus = true) => {
    setOpen(false);
    setError(null);
    if (restoreFocus) chipRef.current?.focus();
  };

  const toggle = () => {
    if (open) return close();
    setDraft(pincode ?? "");
    setError(null);
    setOpen(true);
  };

  // Focus the input when the panel opens; close on outside click.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !chipRef.current?.contains(t)) {
        setOpen(false);
        setError(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const v = draft.trim();
    if (!isValidPincode(v)) {
      setError("Please enter a 6-digit pincode.");
      return;
    }
    setPincode(v);
    close();
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setError("Your browser can't share location. Type your pincode instead.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await fetch(`/api/pincode?lat=${coords.latitude}&lon=${coords.longitude}`);
          const data = (await res.json()) as { pincode?: string; error?: string };
          if (!res.ok || !data.pincode) throw new Error(data.error ?? "lookup failed");
          setPincode(data.pincode);
          close();
        } catch (err) {
          setError(
            err instanceof Error && err.message !== "lookup failed"
              ? err.message
              : "Couldn't find a pincode here. Type it instead?",
          );
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was declined. Type your pincode instead."
            : "Couldn't get your location. Type your pincode instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  };

  return (
    <div className="relative">
      <button
        ref={chipRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="border-lavande text-ink inline-flex items-center gap-1.5 rounded-full border bg-white/55 px-3 py-1.5 text-[13px] whitespace-nowrap backdrop-blur-md transition-colors hover:bg-white/80 sm:text-sm"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="text-muted-ink h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
        >
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
          <circle cx="12" cy="10" r="2.3" />
        </svg>
        <span className="text-muted-ink hidden sm:inline">Deliver to:</span>
        <span className="sr-only sm:hidden">Deliver to:</span>
        <span className="font-medium">
          {pincode ?? (
            <>
              <span className="sm:hidden">Pincode</span>
              <span className="hidden sm:inline">Add pincode</span>
            </>
          )}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label="Delivery pincode"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            className="border-lavande bg-creme/95 absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-3xl border p-4 shadow-[0_24px_60px_-24px_rgba(46,42,51,0.45)] backdrop-blur-xl"
          >
            <form onSubmit={save} className="flex flex-col gap-3">
              <label htmlFor={`${panelId}-pin`} className="text-sm font-medium">
                Your pincode
              </label>
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  id={`${panelId}-pin`}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  pattern="[1-9][0-9]{5}"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
                  placeholder="560001"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${panelId}-err` : undefined}
                  className="border-lavande placeholder:text-muted-ink/70 min-w-0 flex-1 rounded-full border bg-white/80 px-4 py-2 tracking-widest"
                />
                <button
                  type="submit"
                  className="bg-rose text-ink rounded-full px-4 py-2 text-sm font-semibold"
                >
                  Save
                </button>
              </div>
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                className="border-lavande inline-flex items-center justify-center gap-2 rounded-full border bg-white/60 px-4 py-2 text-sm hover:bg-white disabled:opacity-60"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                >
                  <circle cx="12" cy="12" r="3.2" />
                  <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
                </svg>
                {locating ? "Finding you…" : "Use my location"}
              </button>
              {error && (
                <p id={`${panelId}-err`} role="alert" className="text-sm text-[#9B3B3B]">
                  {error}
                </p>
              )}
              <p className="text-muted-ink text-xs">
                Saved only on this device.{" "}
                {pincode && (
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={() => {
                      clearPincode();
                      close();
                    }}
                  >
                    Remove pincode
                  </button>
                )}
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
