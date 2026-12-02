/** Shared domain types for fffshop. */

export type Tier = "premium" | "everyday" | "budget";

export type Mode = "all" | "unique" | "budget";

export const MODES: Mode[] = ["all", "unique", "budget"];

export function isMode(v: unknown): v is Mode {
  return typeof v === "string" && (MODES as string[]).includes(v);
}

export interface Product {
  id: string;
  title: string;
  brand?: string;
  price: number;
  mrp?: number;
  currency: "INR";
  imageUrl: string;
  productUrl: string;
  retailerId: string;
  tier: Tier;
  category?: string;
  rating?: number;
  /** 0–1, used for "Something Unique" ranking. */
  curatedScore?: number;
}

export interface SearchOptions {
  limit: number;
  signal: AbortSignal;
  /** Optional 6-digit Indian pincode. Providers may ignore it. */
  pincode?: string;
}

export interface LookupOptions {
  signal: AbortSignal;
}

export interface SearchProvider {
  id: string;
  name: string;
  tier: Tier;
  /** false when API keys are missing; the provider is then skipped. */
  enabled(): boolean;
  search(q: string, opts: SearchOptions): Promise<Product[]>;
  /**
   * Optional: fetch the current listing for product ids this provider issued
   * (used by the price-drop check). Return only the ids it recognises; unknown
   * or discontinued ids are simply left out.
   */
  lookup?(ids: string[], opts: LookupOptions): Promise<Product[]>;
}

export interface ResultSection {
  id: string;
  title: string;
  products: Product[];
}

export interface SearchResponse {
  query: string;
  mode: Mode;
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  sections: ResultSection[];
  tookMs: number;
}
