/**
 * Tiny in-memory LRU with per-entry TTL. Map preserves insertion order, so the
 * first key is always the least recently used.
 *
 * Note: on serverless hosts (Vercel) each instance has its own memory, so this
 * is a best-effort cache. Swap for Redis/KV when traffic grows.
 */
export class LRUCache<V> {
  private map = new Map<string, { value: V; expires: number }>();

  constructor(
    private maxEntries: number,
    private defaultTtlMs: number,
  ) {}

  get(key: string): V | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.expires <= Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    // Refresh recency.
    this.map.delete(key);
    this.map.set(key, hit);
    return hit.value;
  }

  set(key: string, value: V, ttlMs = this.defaultTtlMs): void {
    this.map.delete(key);
    this.map.set(key, { value, expires: Date.now() + ttlMs });
    while (this.map.size > this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
  }

  delete(key: string): void {
    this.map.delete(key);
  }

  get size(): number {
    return this.map.size;
  }
}

/** Keep one instance per process, surviving Next.js dev hot reloads. */
export function singleton<T>(key: string, create: () => T): T {
  const g = globalThis as unknown as Record<string, T | undefined>;
  return (g[`__goshopp_${key}`] ??= create());
}
