import { NextResponse, type NextRequest } from "next/server";
import { LRUCache, singleton } from "@/lib/cache";

export const dynamic = "force-dynamic";

/**
 * Reverse-geocode coordinates to an Indian pincode. Only called after the user
 * taps "Use my location". Coordinates are rounded to ~100 m, are not logged
 * and are not stored beyond this in-memory cache.
 *
 * Uses OpenStreetMap Nominatim (usage policy: ≤ 1 request/second, identify
 * the app). For production traffic, switch to a commercial geocoder.
 */
const cache = singleton("pincodeCache", () => new LRUCache<string>(1000, 24 * 60 * 60 * 1000));

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  // Rough bounding box for India.
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 6 || lat > 37.5 || lon < 68 || lon > 97.5) {
    return NextResponse.json({ error: "Location is outside India" }, { status: 400 });
  }
  const rLat = lat.toFixed(3);
  const rLon = lon.toFixed(3);
  const key = `${rLat},${rLon}`;
  const cached = cache.get(key);
  if (cached) return NextResponse.json({ pincode: cached });

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${rLat}&lon=${rLon}`,
      {
        headers: { "User-Agent": "goshopp/0.1 (pincode lookup)", "Accept-Language": "en" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      },
    );
    if (!res.ok) throw new Error(`geocoder ${res.status}`);
    const data = (await res.json()) as { address?: { postcode?: string } };
    const pincode = data.address?.postcode?.replace(/\s/g, "");
    if (!pincode || !/^[1-9][0-9]{5}$/.test(pincode)) {
      return NextResponse.json({ error: "No pincode found for this spot" }, { status: 404 });
    }
    cache.set(key, pincode);
    return NextResponse.json({ pincode });
  } catch {
    return NextResponse.json({ error: "Couldn't look up your pincode" }, { status: 502 });
  }
}
