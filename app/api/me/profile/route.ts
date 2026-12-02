import { json, readBody, requireUser } from "@/lib/apiMe";
import { parseClicks, parseSearches } from "@/lib/savedProduct";
import { saveProfile } from "@/lib/userData";

export const dynamic = "force-dynamic";

/** PUT { pincode, recentSearches, clicks } → replace the account's profile. */
export async function PUT(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const body = await readBody(req);
  if (!body) return json({ error: "Invalid body" }, 400);
  await saveProfile(user.id, {
    pincode: typeof body.pincode === "string" ? body.pincode : null,
    recentSearches: parseSearches(body.recentSearches),
    clicks: parseClicks(body.clicks),
  });
  return json({ ok: true });
}
