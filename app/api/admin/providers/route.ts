import { NextResponse, type NextRequest } from "next/server";
import { PROVIDERS } from "@/lib/providers";
import { API, extractItems, fkFetch, toProduct } from "@/lib/providers/flipkart";

export const dynamic = "force-dynamic";

/**
 * Setup check for store providers: which are switched on, and whether a live
 * test search returns products. For Flipkart it also shows the raw response
 * keys, so the field mapping can be confirmed against a real account.
 *
 * Auth: `Authorization: Bearer $CRON_SECRET` (open in local development).
 * Usage: GET /api/admin/providers?q=kettle
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? req.headers.get("authorization") === `Bearer ${secret}`
    : process.env.NODE_ENV === "development";
  if (!authorized) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (req.nextUrl.searchParams.get("q") || "kettle").slice(0, 80);
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(8000)]);

  const providers = await Promise.all(
    PROVIDERS.map(async (p) => {
      let enabled = false;
      try {
        enabled = p.enabled();
      } catch {}
      if (!enabled) return { id: p.id, enabled };
      try {
        const results = await p.search(q, { limit: 10, signal });
        return { id: p.id, enabled, count: results.length, first: results[0] ?? null };
      } catch (err) {
        return { id: p.id, enabled, error: String(err) };
      }
    }),
  );

  let flipkartRaw: unknown = undefined;
  if (PROVIDERS.find((p) => p.id === "flipkart")?.enabled()) {
    try {
      const data = await fkFetch(
        `${API}/1.0/search.json?query=${encodeURIComponent(q)}&resultCount=1`,
        signal,
      );
      const items = extractItems(data);
      flipkartRaw = {
        topLevelKeys: data && typeof data === "object" ? Object.keys(data) : typeof data,
        itemCount: items.length,
        firstItemKeys: items[0] ? Object.keys(items[0].productBaseInfoV1 ?? items[0]) : null,
        firstItemMapped: items[0]
          ? (toProduct(items[0])[0] ?? "dropped: missing id, title, url or price")
          : null,
      };
    } catch (err) {
      flipkartRaw = { error: String(err) };
    }
  }

  return NextResponse.json(
    { query: q, mockDisabled: process.env.FFFSHOP_DISABLE_MOCK === "1", providers, flipkartRaw },
    { headers: { "Cache-Control": "no-store" } },
  );
}
