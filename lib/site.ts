/** Canonical production address (free Vercel domain). Override with NEXT_PUBLIC_SITE_URL, e.g. for a custom domain. */
const PRODUCTION_URL = "https://fffshop.vercel.app";

/**
 * Public site URL for metadata, OG images, robots and sitemap.
 * NEXT_PUBLIC_SITE_URL wins; production uses PRODUCTION_URL; previews use their own Vercel URL.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_ENV === "production"
    ? PRODUCTION_URL
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");
