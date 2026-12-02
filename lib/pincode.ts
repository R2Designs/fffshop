import { useSyncExternalStore } from "react";
import { readJSON, removeKey, subscribeStorage, writeJSON } from "./storage";
import { isValidPincode } from "./savedProduct";
import { emitSync } from "./syncBus";

const KEY = "fffshop:pincode";

export { isValidPincode };

export function getPincode(): string | null {
  const v = readJSON<unknown>(KEY, null);
  return typeof v === "string" && isValidPincode(v) ? v : null;
}

export function setPincode(pin: string): void {
  if (!isValidPincode(pin)) return;
  writeJSON(KEY, pin);
  emitSync({ type: "profile" });
}

export function clearPincode(): void {
  removeKey(KEY);
  emitSync({ type: "profile" });
}

/** Set the pincode from the account's copy (no sync event). */
export function replaceLocalPincode(pin: string | null): void {
  if (pin && isValidPincode(pin)) writeJSON(KEY, pin);
  else removeKey(KEY);
}

/** The saved pincode (null on the server and when unset). */
export function usePincode(): string | null {
  return useSyncExternalStore(subscribeStorage, getPincode, () => null);
}
