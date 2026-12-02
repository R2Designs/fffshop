"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { useSaved } from "@/lib/wishlist";
import { useAccount } from "./AccountProvider";

function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
      />
    </svg>
  );
}

function Avatar({ name, image }: { name: string; image: string | null }) {
  const [broken, setBroken] = useState(false);
  if (image && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- tiny remote avatar; next/image would need remotePatterns
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="h-9 w-9 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="bg-lavande text-ink grid h-9 w-9 place-items-center rounded-full text-sm font-bold">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/**
 * Header account control: "Sign in with Google" when signed out, an avatar
 * with a small menu when signed in, nothing when accounts are not configured.
 */
export function AccountButton() {
  const { status, user, signIn, signOut } = useAccount();
  const saved = useSaved();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status === "off") return null;
  if (status === "loading") return <span aria-hidden className="block h-9 w-9" />;

  if (status === "anonymous" || !user) {
    return (
      <button
        type="button"
        onClick={signIn}
        className="hover:bg-soft flex items-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-3 py-2 text-sm font-semibold whitespace-nowrap shadow-sm sm:px-4"
        aria-label="Sign in with Google"
      >
        <GoogleMark />
        <span className="hidden sm:inline">Sign in</span>
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account: ${user.name}`}
        className="block rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-[#e4e4e4]"
      >
        <Avatar name={user.name} image={user.image} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute top-12 right-0 z-50 w-64 origin-top-right rounded-2xl border border-[#ebebeb] bg-white p-2 text-left shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]"
          >
            <div className="px-3 py-2">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="text-muted-ink truncate text-xs">{user.email}</p>
              <p className="text-muted-ink mt-2 text-xs">{saved.size} saved · synced across your devices</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="hover:bg-soft w-full rounded-xl px-3 py-2 text-left text-sm font-semibold"
            >
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
