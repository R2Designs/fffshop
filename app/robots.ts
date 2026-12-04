import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const site = SITE_URL;

// Private or redirect-only paths. Every group below repeats them, because a crawler that matches a
// named group ignores the "*" group entirely.
const PRIVATE = ["/go/", "/api/", "/w/", "/saved"];

/**
 * AI search and assistant crawlers we want to read goshopp, so answer engines (ChatGPT search,
 * Claude, Perplexity, Gemini and AI Overviews, Copilot, Apple Intelligence, Meta AI and others)
 * can find and cite the guides. Listing them by name keeps them allowed even if the "*" group is
 * tightened later. Google-Extended and Applebot-Extended are robots.txt-only tokens with no crawler.
 */
const AI_AGENTS = [
  // OpenAI
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  // Anthropic
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  // Perplexity
  "PerplexityBot",
  "Perplexity-User",
  // Google (Gemini) and Apple
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  // Microsoft Copilot runs on Bing's index
  "Bingbot",
  // Others
  "Amzn-SearchBot",
  "DuckAssistBot",
  "Meta-WebIndexer",
  "Meta-ExternalAgent",
  "MistralAI-Index",
  "MistralAI-User",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_AGENTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
