"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { AccountProvider } from "./AccountProvider";

/** Global motion settings (honour prefers-reduced-motion) and the account/sync state. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AccountProvider>{children}</AccountProvider>
    </MotionConfig>
  );
}
