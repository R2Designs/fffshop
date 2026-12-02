/**
 * Who is signed in, for the alert settings API.
 *
 * TODO(accounts): once Google sign-in lands, replace the body with
 *   `return getSessionUser()` from "@/lib/auth-server".
 * Until then nobody is signed in, so the settings API answers 401 and the
 * bell asks people to sign in.
 */
export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
}

export async function currentUser(): Promise<SessionUser | null> {
  return null;
}
