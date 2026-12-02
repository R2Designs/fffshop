import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { singleton } from "./cache";
import { getDb, isDbConfigured, schema } from "./db";
import { SITE_URL } from "./site";

/**
 * Accounts are optional: sign-in turns on only when a database and Google
 * OAuth credentials are configured. Without them goshopp stays anonymous and
 * everything keeps living in localStorage.
 */
export function isAuthConfigured(): boolean {
  return (
    isDbConfigured() &&
    Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) &&
    Boolean(process.env.BETTER_AUTH_SECRET)
  );
}

function createAuth() {
  return betterAuth({
    appName: "goshopp",
    baseURL: process.env.BETTER_AUTH_URL ?? SITE_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: "pg", schema, usePlural: true }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        prompt: "select_account",
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 60, // 60 days
      updateAge: 60 * 60 * 24, // refresh daily
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    // Must stay last: lets server actions set auth cookies.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** The Better Auth instance, or null when accounts aren't configured. */
export function getAuth(): Auth | null {
  if (!isAuthConfigured()) return null;
  return singleton("auth", createAuth);
}
