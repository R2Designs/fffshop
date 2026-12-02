import { NextResponse, type NextRequest } from "next/server";
import { getAlertStore } from "@/lib/priceAlerts";
import { currentUser } from "@/lib/priceAlerts/session";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const unauthorized = () =>
  NextResponse.json({ error: "Sign in to get price alerts" }, { status: 401, headers: noStore });

/** GET /api/alerts → the signed-in shopper's watches. */
export async function GET() {
  const user = await currentUser();
  if (!user) return unauthorized();
  const watches = await getAlertStore().getUserWatches(user.id);
  return NextResponse.json({ watches }, { headers: noStore });
}

function optionalNumber(v: unknown, min: number, max: number): number | null | undefined {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined;
}

/** PUT /api/alerts { productId, targetPrice?, minDropPct? } → turn alerts on (or update them). */
export async function PUT(req: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const productId = typeof body?.productId === "string" ? body.productId.slice(0, 200) : "";
  const targetPrice = optionalNumber(body?.targetPrice, 1, 10_000_000);
  const minDropPct = optionalNumber(body?.minDropPct, 1, 90);
  if (!productId || targetPrice === undefined || minDropPct === undefined) {
    return NextResponse.json({ error: "Invalid alert" }, { status: 400, headers: noStore });
  }
  const store = getAlertStore();
  if (!(await store.isSaved(user.id, productId))) {
    return NextResponse.json({ error: "Save the item first" }, { status: 409, headers: noStore });
  }
  await store.setWatch(user.id, productId, { targetPrice, minDropPct });
  return NextResponse.json({ ok: true }, { headers: noStore });
}

/** DELETE /api/alerts?productId= → turn alerts off for one product. */
export async function DELETE(req: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorized();
  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "Missing productId" }, { status: 400, headers: noStore });
  await getAlertStore().removeWatch(user.id, productId);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
