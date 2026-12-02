import { memoryStore, type AlertStore } from "./store";

/**
 * The store the API and cron job use.
 * TODO(accounts): return the Postgres store (lib/priceAlerts/dbStore.ts, on
 * the accounts tables) when DATABASE_URL is set; the in-memory store is for
 * local development only and forgets everything on restart.
 */
export function getAlertStore(): AlertStore {
  return memoryStore();
}

export { runPriceCheck } from "./run";
