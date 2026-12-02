"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth-client";
import { getPincode, replaceLocalPincode } from "@/lib/pincode";
import type { UserData } from "@/lib/savedProduct";
import { removeKey, readJSON, writeJSON } from "@/lib/storage";
import { onSync } from "@/lib/syncBus";
import { getClicks, getRecentSearches, replaceLocalHistory } from "@/lib/taste";
import { getLocalWishlist, replaceLocalWishlist } from "@/lib/wishlist";

export interface AccountUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
}

type Status = "loading" | "off" | "anonymous" | "signed-in";

interface AccountState {
  status: Status;
  user: AccountUser | null;
  signIn: () => void;
  signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountState>({
  status: "loading",
  user: null,
  signIn: () => {},
  signOut: async () => {},
});

export function useAccount(): AccountState {
  return useContext(AccountContext);
}

/** Which account this browser's local data was last merged into. */
const ACCOUNT_KEY = "fffshop:account";
const PROFILE_DEBOUNCE_MS = 1500;
const REFRESH_AFTER_MS = 60_000;

interface MeResponse {
  enabled: boolean;
  user: AccountUser | null;
  data: UserData | null;
}

function applyServerData(d: UserData) {
  replaceLocalWishlist(d.wishlist);
  replaceLocalHistory(d.recentSearches, d.clicks);
  replaceLocalPincode(d.pincode);
}

function localProfile() {
  return { pincode: getPincode(), recentSearches: getRecentSearches(), clicks: getClicks() };
}

async function send(url: string, method: string, body?: unknown, keepalive = false): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method,
      keepalive,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Accounts and sync. Anonymous visitors keep everything in localStorage, as
 * before. When signed in:
 *  - first sign-in on a browser merges its local data into the account;
 *  - after that the account is the source of truth and is pulled on load and
 *    when the tab regains focus;
 *  - local changes are pushed as they happen (wishlist per item, profile
 *    debounced).
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<AccountUser | null>(null);
  const lastPull = useRef(0);
  const profileTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pull = useCallback(async () => {
    let me: MeResponse;
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      me = (await res.json()) as MeResponse;
    } catch {
      // Server trouble: keep working locally, as an anonymous visitor would.
      setStatus((s) => (s === "loading" ? "off" : s));
      return;
    }
    lastPull.current = Date.now();
    if (!me.enabled) return setStatus("off");
    if (!me.user || !me.data) {
      setUser(null);
      return setStatus("anonymous");
    }

    // Don't overwrite a profile change that is still waiting to be pushed.
    if (profileTimer.current) return;

    if (readJSON<string | null>(ACCOUNT_KEY, null) !== me.user.id) {
      const { items, legacyIds } = getLocalWishlist();
      const res = await fetch("/api/me/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlist: items, legacyIds, ...localProfile() }),
      }).catch(() => null);
      if (!res?.ok) {
        // Couldn't merge: show the account's data but retry the merge next load.
        applyServerData(me.data);
      } else {
        applyServerData(((await res.json()) as { data: UserData }).data);
        writeJSON(ACCOUNT_KEY, me.user.id);
      }
    } else {
      applyServerData(me.data);
    }
    setUser(me.user);
    setStatus("signed-in");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from the server
    void pull();
  }, [pull]);

  // Pull other devices' changes when the tab comes back into view.
  useEffect(() => {
    if (status !== "signed-in") return;
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastPull.current > REFRESH_AFTER_MS)
        void pull();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [status, pull]);

  // Push local changes while signed in.
  useEffect(() => {
    if (status !== "signed-in") return;
    const flushProfile = (keepalive = false) => {
      if (profileTimer.current) clearTimeout(profileTimer.current);
      profileTimer.current = null;
      void send("/api/me/profile", "PUT", localProfile(), keepalive);
    };
    const off = onSync((e) => {
      if (e.type === "wishlist:add") void send("/api/me/wishlist", "POST", { item: e.item });
      else if (e.type === "wishlist:remove")
        void send(`/api/me/wishlist?id=${encodeURIComponent(e.id)}`, "DELETE");
      else {
        if (profileTimer.current) clearTimeout(profileTimer.current);
        profileTimer.current = setTimeout(() => flushProfile(), PROFILE_DEBOUNCE_MS);
      }
    });
    const onHide = () => {
      if (profileTimer.current) flushProfile(true);
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      off();
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, [status]);

  const signIn = useCallback(() => {
    void authClient.signIn.social({ provider: "google", callbackURL: window.location.href });
  }, []);

  const signOut = useCallback(async () => {
    if (profileTimer.current) {
      clearTimeout(profileTimer.current);
      profileTimer.current = null;
      await send("/api/me/profile", "PUT", localProfile());
    }
    await authClient.signOut().catch(() => null);
    // The account keeps everything; clear this browser so the next person starts fresh.
    replaceLocalWishlist([]);
    replaceLocalHistory([], []);
    removeKey(ACCOUNT_KEY);
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(() => ({ status, user, signIn, signOut }), [status, user, signIn, signOut]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
