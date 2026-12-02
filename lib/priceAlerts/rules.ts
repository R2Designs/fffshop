/**
 * Pure price-drop rules, no I/O, so they are easy to reason about and test.
 *
 * A watch alerts when the current price falls to its threshold:
 *   - the target price, when the shopper set one, otherwise
 *   - the price when saved, minus minDropPct (default 5%).
 * After an alert it stays quiet until the price drops a further minDropPct
 * below the last alerted price. If the price climbs back above the threshold,
 * the watch re-arms so the next drop alerts again.
 */

export const DEFAULT_MIN_DROP_PCT = 5;

export interface WatchState {
  /** Price when the product was saved: the comparison baseline. */
  baselinePrice: number;
  targetPrice?: number | null;
  minDropPct?: number | null;
  /** Price in the last alert sent for this watch, if any. */
  lastNotifiedPrice?: number | null;
}

export type Decision =
  | { kind: "alert"; price: number; dropAmount: number; dropPct: number }
  | { kind: "rearm" }
  | { kind: "none" };

export function thresholdFor(w: WatchState): number {
  if (w.targetPrice != null && w.targetPrice > 0) return w.targetPrice;
  const pct = clampPct(w.minDropPct);
  return w.baselinePrice * (1 - pct / 100);
}

function clampPct(pct: number | null | undefined): number {
  if (pct == null || !Number.isFinite(pct)) return DEFAULT_MIN_DROP_PCT;
  return Math.min(90, Math.max(1, pct));
}

export function decide(w: WatchState, currentPrice: number): Decision {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0 || !(w.baselinePrice > 0)) return { kind: "none" };

  if (currentPrice > thresholdFor(w)) {
    return w.lastNotifiedPrice != null ? { kind: "rearm" } : { kind: "none" };
  }
  // Below threshold, but only re-alert on a meaningful further drop.
  if (w.lastNotifiedPrice != null) {
    const further = w.lastNotifiedPrice * (1 - clampPct(w.minDropPct) / 100);
    if (currentPrice > further) return { kind: "none" };
  }
  const dropAmount = Math.round(w.baselinePrice - currentPrice);
  if (dropAmount <= 0) return { kind: "none" };
  return {
    kind: "alert",
    price: currentPrice,
    dropAmount,
    dropPct: Math.round((dropAmount / w.baselinePrice) * 100),
  };
}
