import type { SearchProvider } from "../types";
import { affiliateFeedProvider } from "./affiliateFeed";
import { amazonCreatorsProvider } from "./amazonCreators";
import { flipkartProvider } from "./flipkart";
import { mockProvider } from "./mock";

/**
 * Every registered provider. /api/search queries those whose enabled() is true.
 * To add a source: implement SearchProvider in a new file and add it here.
 */
export const PROVIDERS: SearchProvider[] = [
  mockProvider,
  amazonCreatorsProvider,
  flipkartProvider,
  affiliateFeedProvider,
];

export function enabledProviders(): SearchProvider[] {
  return PROVIDERS.filter((p) => {
    try {
      return p.enabled();
    } catch {
      return false;
    }
  });
}
