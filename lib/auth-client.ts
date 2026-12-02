import { createAuthClient } from "better-auth/client";

/** Browser-side Better Auth client (same origin, /api/auth). */
export const authClient = createAuthClient();
