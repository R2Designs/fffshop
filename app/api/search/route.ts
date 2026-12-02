import { NextResponse, type NextRequest } from "next/server";
import { isEmptyTaste, tasteFromParams } from "@/lib/personalize";
import { decodeCursor, firstPageSize, NEXT_PAGE_SIZE, pageOf } from "@/lib/pagination";
import { rank } from "@/lib/ranking";
import { AllProvidersFailedError, searchProducts } from "@/lib/search";
import { isMode, type PagedSection, type SearchResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/search?q=&mode=&pin=&cursor=, plus optional taste params c, b, t, p
 * (lib/personalize.ts) that nudge the curated sections towards the visitor.
 *
 * Without `cursor`: the first page of every section. With `cursor` (a section's
 * `nextCursor`): the next page of that one section only.
 */
export async function GET(req: NextRequest) {
  const started = performance.now();
  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim().slice(0, 100);
  const modeParam = sp.get("mode");
  const mode = isMode(modeParam) ? modeParam : "all";
  const pinParam = sp.get("pin") ?? "";
  const pincode = /^[1-9][0-9]{5}$/.test(pinParam) ? pinParam : undefined;
  const taste = tasteFromParams(sp);
  const personal = !isEmptyTaste(taste);
  const cursorParam = sp.get("cursor");
  const cursor = cursorParam === null ? null : decodeCursor(cursorParam);

  if (!query) {
    return NextResponse.json({ error: "Missing q" }, { status: 400 });
  }
  if (cursorParam !== null && !cursor) {
    return NextResponse.json({ error: "Bad cursor" }, { status: 400 });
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

  const ranked = rank(products, mode, taste);
  let sections: PagedSection[];
  if (cursor) {
    const section = ranked.find((s) => s.id === cursor.s);
    sections = section ? [pageOf(section, cursor.o, NEXT_PAGE_SIZE)] : [];
  } else {
    sections = ranked.map((s) => pageOf(s, 0, firstPageSize(mode)));
  }

  const body: SearchResponse = {
    query,
    mode,
    total: ranked.reduce((n, s) => n + s.products.length, 0),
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
