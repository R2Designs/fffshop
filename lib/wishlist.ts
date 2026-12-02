import { useSyncExternalStore } from "react";
import { readJSON, subscribeStorage, writeJSON } from "./storage";

/** Saved products ("hearts"), kept only in this browser. */
const KEY = "fffshop:saved";
let lastRaw: string | null = null;
let lastSet = new Set<string>();
const EMPTY = new Set<string>();

function snapshot(): Set<string> {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* blocked */
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    const list = readJSON<unknown>(KEY, []);
    lastSet = new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  }
  return lastSet;
}

export function toggleSaved(id: string): boolean {
  const next = new Set(snapshot());
  const saved = !next.has(id);
  if (saved) next.add(id);
  else next.delete(id);
  writeJSON(KEY, [...next].slice(-200));
  return saved;
}

export function useSaved(): Set<string> {
  return useSyncExternalStore(subscribeStorage, snapshot, () => EMPTY);
}
