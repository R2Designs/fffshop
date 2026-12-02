"use client";

import Link from "next/link";
import { useSaved } from "@/lib/wishlist";
import { HeartIcon } from "./PageFrame";

/** Header link to /saved with a small count once something is saved. */
export function SavedLink({ className = "" }: { className?: string }) {
  const count = useSaved().size;
  return (
    <Link
      href="/saved"
      aria-label={count ? `Saved, ${count} ${count === 1 ? "item" : "items"}` : "Saved"}
      className={`hover:bg-soft flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm font-semibold ${className}`}
    >
      <HeartIcon className="text-ink h-[18px] w-[18px]" />
      <span className="hidden sm:inline">Saved</span>
      {count > 0 && (
        <span
          aria-hidden
          className="bg-blush text-ink rounded-full px-1.5 text-xs leading-5 font-bold tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
