import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
}

/** The signed-in user for this request, or null (also null when accounts are off). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const auth = getAuth();
  if (!auth) return null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;
    const { id, email, name, image } = session.user;
    return { id, email, name, image: image ?? null };
  } catch (err) {
    console.error("[fffshop] getSession failed", err);
    return null;
  }
}
