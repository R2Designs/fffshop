/**
 * Retailer image CDNs that real providers are likely to return. Used by
 * next.config.ts (next/image remotePatterns) and to validate shared lists.
 * Mock data uses local photos in /public, so nothing here is needed offline.
 */
export const RETAILER_IMAGE_HOSTS = [
  "m.media-amazon.com",
  "images-eu.ssl-images-amazon.com",
  "*.flixcart.com",
  "images.meesho.com",
  "assets.ajio.com",
  "img.tatacliq.com",
  "*.nykaa.com",
  "*.nykaafashion.com",
  "cdn.zeptonow.com",
  "instamart-media-assets.swiggy.com",
  "media-assets.swiggy.com",
  "cdn.grofers.com",
  "media-ik.croma.com",
  "assets.myntassets.com",
  "*.pepperfry.com",
];

/** True for a same-origin path ("/products/x.jpg") or an https URL on an allowed image host. */
export function isAllowedImageUrl(url: string): boolean {
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return true;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase();
  return RETAILER_IMAGE_HOSTS.some((h) =>
    h.startsWith("*.") ? host.endsWith(h.slice(1)) && host.length > h.length - 1 : host === h,
  );
}
