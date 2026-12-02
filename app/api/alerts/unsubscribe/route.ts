import { type NextRequest } from "next/server";
import { getAlertStore } from "@/lib/priceAlerts";
import { verifyUnsubscribe } from "@/lib/priceAlerts/token";

export const dynamic = "force-dynamic";

function page(title: string, body: string, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · fffshop</title><meta name="robots" content="noindex"></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#FBF8F4;color:#2B2523;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;padding:16px">
<main style="max-width:420px;background:#fff;border-radius:24px;padding:28px;text-align:center">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 10px">${title}</h1>${body}
<p style="margin-top:20px"><a href="/" style="color:#7A706B">Back to fffshop</a></p></main></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const invalid = () =>
  page(
    "Link expired",
    "<p>This unsubscribe link isn’t valid. You can turn alerts off from your wishlist.</p>",
    400,
  );

/**
 * GET shows a confirm button rather than unsubscribing straight away, because
 * mail scanners open links automatically. POST does the work, and also serves
 * one-click unsubscribe from mail apps (RFC 8058 List-Unsubscribe-Post).
 */
export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t") ?? "";
  const claim = verifyUnsubscribe(t);
  if (!claim) return invalid();
  const what = claim.productId === "*" ? "all price alerts" : "price alerts for this item";
  return page(
    "Stop price alerts?",
    `<p>We’ll stop emailing you ${what}.</p>
<form method="post"><input type="hidden" name="t" value="${t.replace(/[^A-Za-z0-9_.-]/g, "")}">
<button style="margin-top:8px;background:#2B2523;color:#fff;border:0;border-radius:999px;padding:10px 20px;font-size:15px;font-weight:600;cursor:pointer">Stop ${what}</button></form>`,
  );
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const t = (form?.get("t") as string | null) ?? req.nextUrl.searchParams.get("t") ?? "";
  const claim = verifyUnsubscribe(t);
  if (!claim) return invalid();
  await getAlertStore().unsubscribe(claim.userId, claim.productId);
  return page(
    "Done",
    `<p>You won’t get ${claim.productId === "*" ? "any more price alerts" : "alerts for that item"}.</p>`,
  );
}
