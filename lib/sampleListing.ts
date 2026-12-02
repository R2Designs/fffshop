/**
 * Sample-catalogue listings carry made-up prices, so the UI never shows those
 * prices: it shows "Check price on <store>" instead. Sample listings are the
 * only ones whose photo is a local /products/* file; live providers always
 * return a retailer CDN URL. Works for saved snapshots too (no schema change).
 */
export function isSampleListing(p: { imageUrl: string }): boolean {
  return p.imageUrl.startsWith("/products/");
}
