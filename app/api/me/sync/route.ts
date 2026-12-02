import { json, readBody, requireUser } from "@/lib/apiMe";
import {
  parseClicks,
  parseSavedProduct,
  parseSearches,
  MAX_SAVED,
  type SavedProduct,
} from "@/lib/savedProduct";
import { mergeUserData } from "@/lib/userData";

export const dynamic = "force-dynamic";

/**
 * POST { wishlist, legacyIds, pincode, recentSearches, clicks }
 * Merge this browser's anonymous data into the account; returns the combined UserData.
 */
export async function POST(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const body = await readBody(req);
  if (!body) return json({ error: "Invalid body" }, 400);

  const wishlist = (Array.isArray(body.wishlist) ? body.wishlist : [])
    .map(parseSavedProduct)
    .filter((x): x is SavedProduct => x !== null)
    .slice(-MAX_SAVED);
  const legacyIds = (Array.isArray(body.legacyIds) ? body.legacyIds : [])
    .filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 300)
    .slice(-MAX_SAVED);

  try {
    const data = await mergeUserData(user.id, {
      wishlist,
      legacyIds,
      pincode: typeof body.pincode === "string" ? body.pincode : null,
      recentSearches: parseSearches(body.recentSearches),
      clicks: parseClicks(body.clicks),
    });
    return json({ data });
  } catch (err) {
    console.error("[fffshop] sync failed", err);
    return json({ error: "Sync failed" }, 500);
  }
}
