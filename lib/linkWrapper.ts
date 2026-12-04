import { withAmazonAssociateTag } from "./providers/amazonCreators";

/**
 * Every outbound click from /go/[id] passes through wrapOutboundUrl().
 * Wrappers are tried in order; the first enabled one that accepts the URL wins.
 * With no credentials configured, the plain URL is returned.
 *
 * To add a network (EarnKaro, Admitad…): implement LinkWrapper and add it to WRAPPERS.
 */
export interface LinkWrapper {
  id: string;
  /** False when credentials are missing. */
  enabled(): boolean;
  /** Whether this wrapper handles this destination. */
  accepts(url: URL): boolean;
  /** Return the tracked URL. Throwing makes us fall through to the next wrapper. */
  wrap(url: URL): string | Promise<string>;
}

/** Amazon Associates: direct tagging beats a network middleman for amazon.in. */
export const amazonAssociatesWrapper: LinkWrapper = {
  id: "amazon-associates",
  enabled: () => Boolean(process.env.AMAZON_ASSOCIATE_TAG),
  accepts: (url) => url.hostname === "amazon.in" || url.hostname.endsWith(".amazon.in"),
  wrap: (url) => withAmazonAssociateTag(url.toString()),
};

/**
 * Cuelinks deep links. Env: CUELINKS_PUBLISHER_ID (required), CUELINKS_API_KEY.
 *
 * CUELINKS_PUBLISHER_ID is the channel ID from Cuelinks → Account → My Channels
 * (the same number as `cId` in the JavaScript install snippet). Links use the
 * format the Cuelinks dashboard's Link Kit generates:
 * https://linksredirect.com/?cid=<channel id>&source=linkkit&url=<encoded url>
 * TODO(cuelinks): with CUELINKS_API_KEY set, switch to the Cuelinks link API to
 * create short tracked links (and sub-ids per click) instead of the redirect format.
 */
export const cuelinksWrapper: LinkWrapper = {
  id: "cuelinks",
  enabled: () => Boolean(process.env.CUELINKS_PUBLISHER_ID),
  accepts: () => true,
  wrap(url) {
    const pub = process.env.CUELINKS_PUBLISHER_ID!;
    return `https://linksredirect.com/?cid=${encodeURIComponent(pub)}&source=linkkit&url=${encodeURIComponent(url.toString())}`;
  },
};

export const WRAPPERS: LinkWrapper[] = [amazonAssociatesWrapper, cuelinksWrapper];

export async function wrapOutboundUrl(raw: string, wrappers: LinkWrapper[] = WRAPPERS): Promise<string> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }
  for (const w of wrappers) {
    try {
      if (w.enabled() && w.accepts(url)) return await w.wrap(url);
    } catch (err) {
      console.warn(`[linkWrapper] ${w.id} failed, trying next`, err);
    }
  }
  return url.toString();
}
