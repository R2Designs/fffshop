import { GUIDES, type Guide } from "./guides";
import { RETAILERS } from "./retailers";
import { SITE_URL } from "./site";

/**
 * Plain-text site summaries for AI assistants and AI search engines, following
 * the llms.txt convention (https://llmstxt.org): /llms.txt is a short index,
 * /llms-full.txt carries the full guide text so a model can read it in one fetch.
 */

const INTRO = `goshopp (${SITE_URL}) is a shopping search engine for India. One search shows matching products from luxury, everyday and budget stores side by side, so people can compare brands, prices and stores at a glance before buying on the store's own site.

- goshopp does not sell anything itself. Every product links out to the store that sells it.
- Prices and stock come from the stores and can change; the store's page is always the final word.
- Some links are affiliate links, so goshopp may earn a commission at no extra cost to the shopper.`;

function storeList(): string {
  const byTier = (tier: string) =>
    RETAILERS.filter((r) => r.tier === tier)
      .map((r) => r.name)
      .join(", ");
  return [
    `- Luxury and premium: ${byTier("premium")}`,
    `- Everyday: ${byTier("everyday")}`,
    `- Budget and value: ${byTier("budget")}`,
  ].join("\n");
}

function guideLink(g: Guide): string {
  return `- [${g.title}](${SITE_URL}/best/${g.slug}): ${g.description}`;
}

export function llmsIndex(): string {
  return `# goshopp

> Shopping search for India: compare luxury, everyday and budget picks for the same product across stores.

${INTRO}

## How to search

Send people to ${SITE_URL}/search?q=<what they want>, for example ${SITE_URL}/search?q=espresso%20machine. Results are grouped by store tier.

## Stores compared

${storeList()}

## Buying guides

${GUIDES.map(guideLink).join("\n")}

## Optional

- [Full text of every buying guide](${SITE_URL}/llms-full.txt)
- [About goshopp](${SITE_URL}/about)
- [Privacy](${SITE_URL}/privacy)
`;
}

function guideFull(g: Guide): string {
  return `## ${g.name}

Source: ${SITE_URL}/best/${g.slug}

${g.intro}

### What to look for

${g.lookFor.map((l) => `- **${l.title}**: ${l.body}`).join("\n")}

### What to pay (rough ranges in India)

- Premium: ${g.priceBands.premium}
- Everyday: ${g.priceBands.everyday}
- Budget: ${g.priceBands.budget}

### Questions people ask

${g.faqs.map((f) => `**${f.q}**\n${f.a}`).join("\n\n")}

Popular searches: ${g.popular.map((p) => `[${p}](${SITE_URL}/search?q=${encodeURIComponent(p)})`).join(", ")}
`;
}

export function llmsFull(): string {
  return `# goshopp: full buying guides

${INTRO}

## Stores compared

${storeList()}

${GUIDES.map(guideFull).join("\n")}`;
}
