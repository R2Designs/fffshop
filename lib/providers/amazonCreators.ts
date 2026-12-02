import type { Product, SearchOptions, SearchProvider } from "../types";

/**
 * Amazon.in via the Amazon Creators API.
 *
 * Amazon retired the Product Advertising API (PA-API 5.0) on 15 May 2026; the
 * Creators API replaces it. This adapter stays disabled until credentials exist.
 *
 * Env:
 *   AMAZON_CREATORS_CREDENTIAL_ID      Creators API credential id
 *   AMAZON_CREATORS_CREDENTIAL_SECRET  Creators API credential secret
 *   AMAZON_ASSOCIATE_TAG               Associates tracking tag, e.g. "fffshop-21"
 *   AMAZON_MARKETPLACE                 defaults to "www.amazon.in"
 *
 * TODO(amazon): implement search once API access is approved:
 *   1. Exchange the credential id/secret for an access token (cache it until expiry).
 *   2. Call the Creators API item search for `q` on the amazon.in marketplace,
 *      with the partner tag set to AMAZON_ASSOCIATE_TAG.
 *   3. Map each item to `Product` (title, brand, price/listPrice in INR, primary
 *      image, detail page URL), with tier "budget" and retailerId "amazon".
 *   Check field names and endpoints against Amazon's current Creators API docs;
 *   they differ from PA-API 5.0.
 */

const env = () => ({
  id: process.env.AMAZON_CREATORS_CREDENTIAL_ID,
  secret: process.env.AMAZON_CREATORS_CREDENTIAL_SECRET,
  tag: process.env.AMAZON_ASSOCIATE_TAG,
  marketplace: process.env.AMAZON_MARKETPLACE ?? "www.amazon.in",
});

export const amazonCreatorsProvider: SearchProvider = {
  id: "amazon-creators",
  name: "Amazon.in (Creators API)",
  tier: "budget",
  enabled() {
    const e = env();
    return Boolean(e.id && e.secret && e.tag);
  },
  async search(_q: string, _opts: SearchOptions): Promise<Product[]> {
    throw new Error("Amazon Creators API adapter is not implemented yet (see TODO in amazonCreators.ts)");
  },
};

/**
 * Add the Associates tag to any amazon.in URL so plain affiliate links earn
 * commission before API access is approved. Other URLs are returned unchanged.
 */
export function withAmazonAssociateTag(rawUrl: string, tag = process.env.AMAZON_ASSOCIATE_TAG): string {
  if (!tag) return rawUrl;
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    if (host !== "amazon.in" && !host.endsWith(".amazon.in")) return rawUrl;
    url.searchParams.set("tag", tag);
    return url.toString();
  } catch {
    return rawUrl;
  }
}
