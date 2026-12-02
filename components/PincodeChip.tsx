"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { clearPincode, isValidPincode, setPincode, usePincode } from "@/lib/pincode";

type Props = {
  /** "segment": two-line, inside the hero pill. "inline": one line, inside the header pill. "chip": standalone. */
  variant?: "segment" | "inline" | "chip";
  onOpenChange?: (open: boolean) => void;
};

/**
 * "Deliver to" control. Location is strictly opt-in: geolocation is requested
 * only when the user taps "Use my location", never on page load.
 */
export function PincodeChip({ variant = "chip", onOpenChange }: Props) {
  const pincode = usePincode();
  const [open, setOpenState] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = (v: boolean) => {
    setOpenState(v);
    onOpenChange?.(v);
  };

  const close = (restoreFocus = true) => {
    setOpen(false);
    setError(null);
    if (restoreFocus) triggerRef.current?.focus();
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
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) {
        setOpenState(false);
        onOpenChange?.(false);
        setError(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, onOpenChange]);

  const save = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  const pin = (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );

  return (
    <div className="relative">
      {variant === "inline" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`Deliver to: ${pincode ?? "add pincode"}`}
          className={`hover:bg-soft flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
            open ? "bg-soft" : ""
          } ${pincode ? "text-ink" : "text-muted-ink"}`}
        >
          {pin}
          {pincode ?? "Pincode"}
        </button>
      ) : variant === "segment" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={panelId}
          className={`hover:bg-soft flex flex-col items-start rounded-full px-5 py-1.5 text-left transition-colors ${
            open ? "bg-soft" : ""
          }`}
        >
          <span className="text-xs font-semibold">Deliver to</span>
          <span className={`text-sm whitespace-nowrap ${pincode ? "text-ink" : "text-muted-ink"}`}>
            {pincode ?? "Add pincode"}
          </span>
        </button>
      ) : (
        <motion.button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={panelId}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          className="border-line text-ink inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:shadow-md sm:text-sm"
        >
          {pin}
          <span className="text-muted-ink font-normal">Deliver to:</span>
          <span>{pincode ?? "Add pincode"}</span>
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label="Delivery pincode"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            className="border-line absolute right-0 z-50 mt-3 w-[min(20rem,calc(100vw-2rem))] origin-top-right rounded-3xl border bg-white p-5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.25)]"
          >
            <div className="flex flex-col gap-3">
              <label htmlFor={`${panelId}-pin`} className="text-base font-semibold">
                Where should it arrive?
              </label>
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  id={`${panelId}-pin`}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") save(e);
                  }}
                  placeholder="560001"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${panelId}-err` : undefined}
                  className="border-line focus:border-ink min-w-0 flex-1 rounded-xl border px-4 py-2.5 tracking-widest outline-none"
                />
                <button
                  type="button"
                  onClick={save}
                  className="fffshop-button rounded-xl px-4 py-2.5 text-sm font-semibold"
                >
                  Save
                </button>
              </div>
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                className="border-line hover:bg-soft inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium disabled:opacity-60"
              >
                {pin}
                {locating ? "Finding you…" : "Use my location"}
              </button>
              {error && (
                <p id={`${panelId}-err`} role="alert" className="text-sm text-[#B42318]">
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
