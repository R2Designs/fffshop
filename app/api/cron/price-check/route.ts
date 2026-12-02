import { NextResponse, type NextRequest } from "next/server";
import { getAlertStore, runPriceCheck } from "@/lib/priceAlerts";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Daily price-drop check, called by Vercel Cron (see vercel.json).
 * Vercel sends `Authorization: Bearer $CRON_SECRET`; without a matching secret
 * the route refuses, except in local development.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? req.headers.get("authorization") === `Bearer ${secret}`
    : process.env.NODE_ENV === "development";
  if (!authorized) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const report = await runPriceCheck(getAlertStore(), req.signal);
  console.info("[price-alerts] run", JSON.stringify(report));
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
