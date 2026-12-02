/**
 * Safe localStorage helpers: storage can be missing (SSR), blocked (privacy
 * modes) or full, so every access is wrapped and falls back quietly.
 */

export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    // Let other components in this tab react (the native "storage" event only fires cross-tab).
    window.dispatchEvent(new CustomEvent("fffshop:storage", { detail: key }));
  } catch {
    /* storage unavailable: ignore */
  }
}

export function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent("fffshop:storage", { detail: key }));
  } catch {
    /* ignore */
  }
}

/** Subscribe to changes of our keys, in this tab and others (for useSyncExternalStore). */
export function subscribeStorage(callback: () => void): () => void {
  window.addEventListener("fffshop:storage", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("fffshop:storage", callback);
    window.removeEventListener("storage", callback);
  };
}
