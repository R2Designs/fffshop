import { NextResponse, type NextRequest } from "next/server";
import { LRUCache, singleton } from "@/lib/cache";
import { normalize } from "@/lib/matching";
import { rememberProducts } from "@/lib/productStore";
import { enabledProviders } from "@/lib/providers";
import { dedupe, paginate, rank } from "@/lib/ranking";
import { getRetailer, isRetailerUrl } from "@/lib/retailers";
import { isMode, type Product, type SearchProvider, type SearchResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const PROVIDER_TIMEOUT_MS = 2500;
const PER_PROVIDER_LIMIT = 200;
const PAGE_SIZE = 24;
const CACHE_TTL_MS = 10 * 60 * 1000;

/** Normalised + de-duplicated products per (query, pincode), for 10 minutes. */
const cache = singleton("searchCache", () => new LRUCache<Product[]>(500, CACHE_TTL_MS));

/** Run one provider with its own 2.5s timeout; also aborts if the client goes away. */
async function runProvider(p: SearchProvider, q: string, pincode: string | undefined, parent: AbortSignal) {
  const ac = new AbortController();
  const onParentAbort = () => ac.abort(parent.reason);
  parent.addEventListener("abort", onParentAbort, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Race against the timer too, in case a provider ignores its signal.
    return await Promise.race([
      p.search(q, { limit: PER_PROVIDER_LIMIT, signal: ac.signal, pincode }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          ac.abort(new Error(`${p.id} timed out after ${PROVIDER_TIMEOUT_MS}ms`));
          reject(new Error(`${p.id} timed out`));
        }, PROVIDER_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", onParentAbort);
  }
}

/** Drop malformed items and make every product safe to render and link to. */
function sanitize(products: Product[]): Product[] {
  return products.flatMap((p) => {
    const retailer = getRetailer(p.retailerId);
    const price = Math.round(Number(p.price));
    if (!retailer || !p.id || !p.title || !Number.isFinite(price) || price <= 0) return [];
    if (!isRetailerUrl(p.productUrl)) return [];
    const mrp = p.mrp && p.mrp > price ? Math.round(p.mrp) : undefined;
    return [
      {
        ...p,
        title: p.title.trim().slice(0, 140),
        price,
        mrp,
        currency: "INR" as const,
        tier: retailer.tier,
        curatedScore: p.curatedScore === undefined ? undefined : Math.min(1, Math.max(0, p.curatedScore)),
      },
    ];
  });
}

export async function GET(req: NextRequest) {
  const started = performance.now();
  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim().slice(0, 100);
  const modeParam = sp.get("mode");
  const mode = isMode(modeParam) ? modeParam : "all";
  const page = Math.max(1, Math.min(50, Number.parseInt(sp.get("page") ?? "1", 10) || 1));
  const pinParam = sp.get("pin") ?? "";
  const pincode = /^[1-9][0-9]{5}$/.test(pinParam) ? pinParam : undefined;

  if (!query) {
    return NextResponse.json({ error: "Missing q" }, { status: 400 });
  }

  const key = `${normalize(query)}|${pincode ?? ""}`;
  let products = cache.get(key);

  if (!products) {
    const providers = enabledProviders();
    const settled = await Promise.allSettled(
      providers.map((p) => runProvider(p, query, pincode, req.signal)),
    );
    const merged: Product[] = [];
    settled.forEach((r, i) => {
      if (r.status === "fulfilled") merged.push(...r.value);
      else console.warn(`[search] provider ${providers[i].id} failed:`, String(r.reason));
    });
    products = dedupe(sanitize(merged));
    const allFailed = providers.length > 0 && settled.every((r) => r.status === "rejected");
    if (allFailed) {
      return NextResponse.json({ error: "All providers failed" }, { status: 502 });
    }
    cache.set(key, products);
    rememberProducts(products);
  }

  const { sections, total, hasMore } = paginate(rank(products, mode), page, PAGE_SIZE);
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
    headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" },
  });
}
