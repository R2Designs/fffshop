import { NextResponse, type NextRequest } from "next/server";
import { isEmptyTaste, tasteFromParams } from "@/lib/personalize";
import { paginate, rank } from "@/lib/ranking";
import { AllProvidersFailedError, searchProducts } from "@/lib/search";
import { isMode, type SearchResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

/** GET /api/search?q=&mode=&page=&pin= plus optional taste params c, b, t, p (lib/personalize.ts). */
export async function GET(req: NextRequest) {
  const started = performance.now();
  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim().slice(0, 100);
  const modeParam = sp.get("mode");
  const mode = isMode(modeParam) ? modeParam : "all";
  const page = Math.max(1, Math.min(50, Number.parseInt(sp.get("page") ?? "1", 10) || 1));
  const pinParam = sp.get("pin") ?? "";
  const pincode = /^[1-9][0-9]{5}$/.test(pinParam) ? pinParam : undefined;
  const taste = tasteFromParams(sp);
  const personal = !isEmptyTaste(taste);

  if (!query) {
    return NextResponse.json({ error: "Missing q" }, { status: 400 });
  }

  let products;
  try {
    products = await searchProducts(query, pincode, req.signal);
  } catch (err) {
    if (err instanceof AllProvidersFailedError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    throw err;
  }

  const { sections, total, hasMore } = paginate(rank(products, mode, taste), page, PAGE_SIZE);
  const body: SearchResponse = {
    query,
    mode,
    page,
    pageSize: PAGE_SIZE,
    total,
    hasMore,
    sections,
    tookMs: Math.round(performance.now() - started),
  };
  return NextResponse.json(body, {
    headers: {
      // Personalised orderings are never kept in shared caches.
      "Cache-Control": personal
        ? "private, max-age=60"
        : "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
