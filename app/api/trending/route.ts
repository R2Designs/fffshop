import { NextResponse, type NextRequest } from "next/server";
import { searchProducts } from "@/lib/search";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Categories featured on the home page, with how many picks each. */
const FEATURED = [
  "perfume",
  "kettle",
  "sneakers",
  "headphones",
  "table lamp",
  "handbag",
  "linen shirt",
  "coffee maker",
];

/**
 * GET /api/trending: a mixed shelf for the home page, built from the same
 * search pipeline: per category, the most curated pick plus the best bargain.
 */
export async function GET(req: NextRequest) {
  const results = await Promise.allSettled(FEATURED.map((q) => searchProducts(q, undefined, req.signal)));
  const picks: Product[] = [];
  const seen = new Set<string>();
  const add = (p?: Product) => {
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      picks.push(p);
    }
  };
  for (const r of results) {
    if (r.status !== "fulfilled" || r.value.length === 0) continue;
    const byCurated = [...r.value].sort((a, b) => (b.curatedScore ?? 0) - (a.curatedScore ?? 0));
    const byPrice = [...r.value].sort((a, b) => a.price - b.price);
    add(byCurated[0]);
    add(byPrice[Math.min(1, byPrice.length - 1)]);
    add(byCurated[Math.floor(byCurated.length / 2)]);
  }
  return NextResponse.json(
    { products: picks.slice(0, 20) },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=3600" } },
  );
}
