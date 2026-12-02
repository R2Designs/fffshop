import { useSyncExternalStore } from "react";
import { readJSON, removeKey, subscribeStorage, writeJSON } from "./storage";

const KEY = "fffshop:pincode";

/** Indian pincodes are 6 digits and never start with 0. */
export function isValidPincode(v: string): boolean {
  return /^[1-9][0-9]{5}$/.test(v);
}

export function getPincode(): string | null {
  const v = readJSON<unknown>(KEY, null);
  return typeof v === "string" && isValidPincode(v) ? v : null;
}

export function setPincode(pin: string): void {
  if (isValidPincode(pin)) writeJSON(KEY, pin);
}

export function clearPincode(): void {
  removeKey(KEY);
}

/** The saved pincode (null on the server and when unset). */
export function usePincode(): string | null {
  return useSyncExternalStore(subscribeStorage, getPincode, () => null);
}
