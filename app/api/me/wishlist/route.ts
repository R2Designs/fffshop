import { json, readBody, requireUser } from "@/lib/apiMe";
import { parseSavedProduct } from "@/lib/savedProduct";
import { addWishlistItem, getWishlist, removeWishlistItem } from "@/lib/userData";

export const dynamic = "force-dynamic";

/** GET → { wishlist: SavedProduct[] } (oldest first). */
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  return json({ wishlist: await getWishlist(user.id) });
}

/** POST { item: SavedProduct } → save it. */
export async function POST(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const item = parseSavedProduct((await readBody(req))?.item);
  if (!item) return json({ error: "Invalid item" }, 400);
  if (!(await addWishlistItem(user.id, item))) return json({ error: "Unknown store link" }, 422);
  return json({ ok: true });
}

/** DELETE ?id=<productId> → unsave it. */
export async function DELETE(req: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get("id");
  if (!id || id.length > 300) return json({ error: "Missing id" }, 400);
  await removeWishlistItem(user.id, id);
  return json({ ok: true });
}
