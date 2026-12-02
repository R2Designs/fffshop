import { useSyncExternalStore } from "react";
import { readJSON, removeKey, subscribeStorage, writeJSON } from "../storage";
import type { SavedProduct } from "../savedProduct";

/** This browser's own published share (one per browser), with its edit token. */
export interface MyShare {
  id: string;
  token: string;
  title: string;
  ownerName?: string;
  /** Fingerprint of the ids + prices that were published, to spot changes. */
  signature: string;
  sharedAt: number;
}

const KEY = "fffshop:share";
let lastRaw: string | null | undefined;
let last: MyShare | null = null;

function snapshot(): MyShare | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* blocked */
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    const v = readJSON<Partial<MyShare> | null>(KEY, null);
    last = v && typeof v.id === "string" && typeof v.token === "string" ? (v as MyShare) : null;
  }
  return last;
}

export function useMyShare(): MyShare | null {
  return useSyncExternalStore(subscribeStorage, snapshot, () => null);
}

export function listSignature(items: SavedProduct[]): string {
  return items.map((i) => `${i.id}:${i.price}`).join("|");
}

export function shareUrl(id: string): string {
  return `${window.location.origin}/w/${id}`;
}

async function call(path: string, init: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  const data = res.status === 204 ? {} : ((await res.json().catch(() => ({}))) as Record<string, unknown>);
  if (!res.ok) {
    const err = new Error(typeof data.error === "string" ? data.error : "Something went wrong. Try again?");
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return data;
}

/** Publish the list, or update this browser's existing share in place. Returns the share id. */
export async function publishShare(
  items: SavedProduct[],
  opts: { title: string; ownerName?: string },
): Promise<string> {
  const body = JSON.stringify({ title: opts.title, ownerName: opts.ownerName, items });
  const mine = snapshot();
  const record = (id: string, token: string) =>
    writeJSON(KEY, {
      id,
      token,
      title: opts.title,
      ownerName: opts.ownerName,
      signature: listSignature(items),
      sharedAt: Date.now(),
    } satisfies MyShare);

  if (mine) {
    try {
      await call(`/api/share/${mine.id}`, {
        method: "PUT",
        body,
        headers: { Authorization: `Bearer ${mine.token}` },
      });
      record(mine.id, mine.token);
      return mine.id;
    } catch (e) {
      // The old share is gone (deleted, or a dev server restarted): publish a fresh one.
      if ((e as { status?: number }).status !== 404) throw e;
    }
  }
  const data = await call("/api/share", { method: "POST", body });
  record(String(data.id), String(data.token));
  return String(data.id);
}

/** Take the link down for everyone. */
export async function stopSharing(): Promise<void> {
  const mine = snapshot();
  if (!mine) return;
  try {
    await call(`/api/share/${mine.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${mine.token}` },
    });
  } catch (e) {
    if ((e as { status?: number }).status !== 404) throw e;
  }
  removeKey(KEY);
}
