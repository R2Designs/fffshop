import { NextResponse, type NextRequest } from "next/server";
import { categoryQuery, pickForYou, tasteFromParams } from "@/lib/personalize";
import type { Category } from "@/lib/retailers";
import { searchProducts } from "@/lib/search";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const LIMIT = 24;

/**
 * GET /api/picks?c=&b=&t=&p=: "Picked for you" from the visitor's taste
 * summary (see lib/personalize.ts). Candidates come from the same search
 * pipeline, one search per favourite category. Nothing is stored; the
 * response is private so shared caches never hold one person's picks.
 */
export async function GET(req: NextRequest) {
  const taste = tasteFromParams(req.nextUrl.searchParams);
  const cats = Object.keys(taste.categories) as Category[];
  if (cats.length === 0) {
    return NextResponse.json({ picks: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const results = await Promise.allSettled(
    cats.map((c) => searchProducts(categoryQuery(c), undefined, req.signal)),
  );
  const pool = new Map<string, Product>();
  for (const r of results) {
    if (r.status === "fulfilled") for (const p of r.value) pool.set(p.id, p);
  }

  const picks = pickForYou([...pool.values()], taste, LIMIT);
  return NextResponse.json({ picks }, { headers: { "Cache-Control": "private, max-age=60" } });
}
