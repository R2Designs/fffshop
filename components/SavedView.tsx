"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { listSignature, publishShare, shareUrl, stopSharing, useMyShare } from "@/lib/share/client";
import { isSampleListing } from "@/lib/sampleListing";
import type { SavedProduct } from "@/lib/savedProduct";
import { useSaved, useSavedProducts } from "@/lib/wishlist";
import { HeartIcon } from "./PageFrame";
import { PriceAlertToggle } from "./PriceAlertToggle";
import { ProductGrid } from "./ProductGrid";
import { savedToProduct } from "./savedProduct";

const EASE = [0.22, 1, 0.36, 1] as const;
const noop = () => () => {};

/** Small per-item controls under each saved card: the price-alert bell (signed-in only). */
function SavedItemExtras({ item }: { item: SavedProduct }) {
  // No price alerts on sample listings: their prices are made up.
  if (isSampleListing(item)) return null;
  return (
    <div className="mt-2 px-0.5">
      <PriceAlertToggle productId={item.id} title={item.title} />
    </div>
  );
}

export function SavedView() {
  const items = useSavedProducts();
  // Entries saved before snapshots existed have only an id, so they can't be shown or shared yet.
  const hidden = Math.max(0, useSaved().size - items.length);
  // false during SSR and the first client render, so saved items never cause a hydration mismatch.
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const products = useMemo(() => items.map(savedToProduct), [items]);

  return (
    <>
      <section className="border-line relative z-10 rounded-[28px] border bg-white p-6 shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-muted-ink flex items-center gap-1.5 text-sm font-semibold">
              <HeartIcon /> Saved on this device
            </p>
            <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your wishlist
            </h1>
            <p className="text-muted-ink mt-1.5">
              {hydrated
                ? items.length === 0
                  ? "Nothing saved yet."
                  : `${items.length} ${items.length === 1 ? "thing" : "things"} you love.`
                : " "}
            </p>
          </div>
          {hydrated && items.length > 0 && <SharePanel items={items} />}
        </div>
      </section>

      <div className="mt-10 pb-6">
        {!hydrated ? null : items.length === 0 ? (
          <EmptySaved />
        ) : (
          <ProductGrid
            products={products}
            query="saved"
            renderFooter={(p) => {
              const item = byId.get(p.id);
              return item ? <SavedItemExtras item={item} /> : null;
            }}
          />
        )}
        {hydrated && hidden > 0 && (
          <p className="text-muted-ink mt-8 text-center text-sm">
            {hidden} older {hidden === 1 ? "save is" : "saves are"} from before saved details were kept, so{" "}
            {hidden === 1 ? "it" : "they"} can’t be shown or shared yet.
          </p>
        )}
      </div>
    </>
  );
}

function EmptySaved() {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <HeartIcon className="text-ink h-12 w-12" />
      <h2 className="mt-5 text-2xl font-bold">Tap the heart on anything you like.</h2>
      <p className="text-muted-ink mt-2 max-w-md">
        Your saves collect here, and you can share them with one link, for birthdays, wedding lists or “please
        buy me this”.
      </p>
      <Link href="/" className="bg-primary mt-6 rounded-full px-5 py-3 text-sm font-semibold text-white">
        Start searching
      </Link>
    </div>
  );
}

type Status = { kind: "idle" } | { kind: "busy"; what: string } | { kind: "error"; message: string };

function SharePanel({ items }: { items: SavedProduct[] }) {
  const mine = useMyShare();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);

  const signature = listSignature(items);
  const outOfDate = Boolean(mine && mine.signature !== signature);
  const busy = status.kind === "busy";

  // Keep an existing link in step with the list, a moment after it changes.
  useEffect(() => {
    if (!mine || mine.signature === signature || items.length === 0) return;
    const t = setTimeout(() => {
      publishShare(items, { title: mine.title, ownerName: mine.ownerName }).catch(() => {
        /* the "Update link" button stays visible */
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [mine, signature, items]);

  const run = async (what: string, fn: () => Promise<unknown>) => {
    setStatus({ kind: "busy", what });
    try {
      await fn();
      setStatus({ kind: "idle" });
      return true;
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Something went wrong." });
      return false;
    }
  };

  const create = async () => {
    const ok = await run("Creating your link…", async () => {
      const id = await publishShare(items, {
        title: title.trim() || "My fffshop wishlist",
        ownerName: ownerName.trim() || undefined,
      });
      await copy(shareUrl(id));
    });
    if (ok) setOpen(false);
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is visible to copy by hand */
    }
  };

  const nativeShare = async (url: string, text: string) => {
    try {
      await navigator.share({ title: text, text, url });
    } catch {
      /* dismissed */
    }
  };

  if (mine) {
    const url = shareUrl(mine.id);
    return (
      <div className="w-full max-w-md">
        <p className="text-sm font-semibold">
          Shared as “{mine.title}”
          <span className="text-muted-ink font-normal">
            {" "}
            · {outOfDate ? "updating…" : "anyone with the link can view"}
          </span>
        </p>
        <div className="border-line bg-soft mt-2 flex items-center gap-2 rounded-full border p-1.5 pl-4">
          <input
            readOnly
            value={url}
            aria-label="Share link"
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => copy(url)}
            className="bg-primary shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white"
          >
            {copied ? "Copied!" : "Copy link"}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button
              type="button"
              onClick={() => nativeShare(url, mine.title)}
              className="underline-offset-4 hover:underline"
            >
              Share…
            </button>
          )}
          <a href={url} target="_blank" rel="noopener" className="underline-offset-4 hover:underline">
            Open
          </a>
          {outOfDate && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run("Updating…", () => publishShare(items, { title: mine.title, ownerName: mine.ownerName }))
              }
              className="underline-offset-4 hover:underline"
            >
              Update link
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => run("Stopping…", stopSharing)}
            className="text-muted-ink underline-offset-4 hover:underline"
          >
            Stop sharing
          </button>
        </div>
        <StatusLine status={status} />
      </div>
    );
  }

  return (
    <div className="w-full max-w-md sm:w-auto">
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.button
            key="cta"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            whileTap={{ scale: 0.96 }}
            className="bg-primary flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white"
          >
            <ShareIcon /> Share this list
          </motion.button>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
            className="w-full space-y-3 sm:w-[360px]"
          >
            <label className="block text-sm font-semibold">
              Name your list
              <input
                autoFocus
                value={title}
                maxLength={60}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="My fffshop wishlist"
                className="border-line focus:border-ink mt-1 w-full rounded-xl border px-3.5 py-2.5 font-normal outline-none"
              />
            </label>
            <label className="block text-sm font-semibold">
              Your name <span className="text-muted-ink font-normal">(optional)</span>
              <input
                value={ownerName}
                maxLength={40}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Raj"
                autoComplete="given-name"
                className="border-line focus:border-ink mt-1 w-full rounded-xl border px-3.5 py-2.5 font-normal outline-none"
              />
            </label>
            <p className="text-muted-ink text-xs">
              Anyone with the link can see these {items.length} products. The link updates when you change
              your list, and you can stop sharing any time.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="bg-primary rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                Create link
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="hover:bg-soft rounded-full px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
            <StatusLine status={status} />
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusLine({ status }: { status: Status }) {
  if (status.kind === "idle") return null;
  return (
    <p
      role={status.kind === "error" ? "alert" : "status"}
      className={`mt-2 text-sm ${status.kind === "error" ? "text-[#B3261E]" : "text-muted-ink"}`}
    >
      {status.kind === "error" ? status.message : status.what}
    </p>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
