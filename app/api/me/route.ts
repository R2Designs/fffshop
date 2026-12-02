import { isAuthConfigured } from "@/lib/auth";
import { getSessionUser } from "@/lib/auth-server";
import { json } from "@/lib/apiMe";
import { getUserData } from "@/lib/userData";

export const dynamic = "force-dynamic";

/** GET → { enabled, user, data }. `enabled` is false when accounts aren't configured. */
export async function GET() {
  if (!isAuthConfigured()) return json({ enabled: false, user: null, data: null });
  const user = await getSessionUser();
  if (!user) return json({ enabled: true, user: null, data: null });
  try {
    return json({ enabled: true, user, data: await getUserData(user.id) });
  } catch (err) {
    console.error("[fffshop] /api/me failed", err);
    return json({ error: "Could not load your account" }, 500);
  }
}
