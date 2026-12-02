import { singleton } from "../cache";
import { isDbConfigured } from "../db";
import { DbAlertStore } from "./dbStore";
import { memoryStore, type AlertStore } from "./store";

/**
 * Postgres when accounts are configured (DATABASE_URL); otherwise an
 * in-memory store that only exists for local development.
 */
export function getAlertStore(): AlertStore {
  return isDbConfigured() ? singleton("priceAlertDbStore", () => new DbAlertStore()) : memoryStore();
}

export { runPriceCheck } from "./run";
