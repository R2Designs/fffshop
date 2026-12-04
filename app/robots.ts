import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const site = SITE_URL;

/** Pages that are private to a shopper or are redirects; never worth indexing. */
const PRIVATE = ["/go/", "/api/", "/w/", "/saved"];

/**
 * AI search and assistant crawlers, named so they are welcome explicitly
 * (some site owners block them; goshopp wants to be cited in AI answers).
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "Meta-ExternalAgent",
  "MistralAI-User",
  "DuckAssistBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
