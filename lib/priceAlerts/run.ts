import { renderAlertEmail, sendEmail, type DropItem } from "./email";
import { lookupCurrent } from "./lookup";
import { decide } from "./rules";
import type { AlertStore } from "./store";

const MAX_ITEMS_PER_EMAIL = 20;

export interface RunReport {
  watches: number;
  products: number;
  priced: number;
  alerts: number;
  emails: { sent: number; logged: number; failed: number };
  rearmed: number;
  tookMs: number;
}

/**
 * The daily price check:
 *   1. load every active watch (wishlist item with alerts on),
 *   2. ask the providers for each product's current price, once per product,
 *   3. store a price snapshot per product,
 *   4. decide per watch, and send one digest email per shopper.
 * A watch is marked notified only after its email went out, so a failed send
 * is retried on the next run.
 */
export async function runPriceCheck(
  store: AlertStore,
  signal: AbortSignal,
  now = new Date(),
): Promise<RunReport> {
  const started = performance.now();
  const watches = await store.listActiveWatches();
  const ids = [...new Set(watches.map((w) => w.product.id))];
  const current = await lookupCurrent(ids, signal);

  await store.recordSnapshots(
    [...current.values()].map((p) => ({
      productId: p.id,
      price: p.price,
      mrp: p.mrp ?? null,
      checkedAt: now,
    })),
  );

  const byUser = new Map<string, DropItem[]>();
  let rearmed = 0;
  for (const watch of watches) {
    const p = current.get(watch.product.id);
    if (!p) continue;
    const d = decide(watch, p.price);
    if (d.kind === "rearm") {
      await store.rearm(watch.userId, watch.product.id);
      rearmed++;
    } else if (d.kind === "alert") {
      const list = byUser.get(watch.userId) ?? [];
      list.push({ watch, price: d.price, dropAmount: d.dropAmount, dropPct: d.dropPct });
      byUser.set(watch.userId, list);
    }
  }

  const emails = { sent: 0, logged: 0, failed: 0 };
  let alerts = 0;
  for (const items of byUser.values()) {
    // Biggest drops first; cap the digest so it stays readable (the rest go next run).
    const batch = items.sort((a, b) => b.dropPct - a.dropPct).slice(0, MAX_ITEMS_PER_EMAIL);
    try {
      const result = await sendEmail(renderAlertEmail(batch), signal);
      emails[result]++;
      for (const it of batch) await store.markNotified(it.watch.userId, it.watch.product.id, it.price, now);
      alerts += batch.length;
    } catch (err) {
      if (signal.aborted) throw err;
      emails.failed++;
      console.error("[price-alerts] email failed:", err instanceof Error ? err.message : err);
    }
  }

  return {
    watches: watches.length,
    products: ids.length,
    priced: current.size,
    alerts,
    emails,
    rearmed,
    tookMs: Math.round(performance.now() - started),
  };
}
