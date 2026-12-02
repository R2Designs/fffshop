import { NextResponse, type NextRequest } from "next/server";
import { wrapOutboundUrl } from "@/lib/linkWrapper";
import { findProduct } from "@/lib/productStore";
import { isRetailerUrl } from "@/lib/retailers";

export const dynamic = "force-dynamic";

/**
 * Outbound click redirect: /go/<productId>[?u=<retailer url>]
 *
 * 1. Resolve the destination from the product store (or the `u` fallback, which
 *    must point at a known retailer domain, so this can't be an open redirect).
 * 2. Log the click (server console for now; the client also logs to localStorage).
 * 3. Pass the URL through lib/linkWrapper.ts for affiliate tracking.
 * 4. 302 to the retailer.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = findProduct(id);
  const fallback = req.nextUrl.searchParams.get("u");
  const destination = product?.productUrl ?? (fallback && isRetailerUrl(fallback) ? fallback : null);

  if (!destination) {
    return NextResponse.redirect(new URL("/?missing=1", req.url), {
      status: 302,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const target = await wrapOutboundUrl(destination);
  console.info(
    JSON.stringify({
      event: "outbound_click",
      productId: id,
      retailerId: product?.retailerId,
      tier: product?.tier,
      price: product?.price,
      at: new Date().toISOString(),
    }),
  );

  return NextResponse.redirect(target, {
    status: 302,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer-when-downgrade",
    },
  });
}
