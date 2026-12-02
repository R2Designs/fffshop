import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth-server";
import { getShareStore, tokenMatches } from "@/lib/share";
import { isShareId, parseShareInput } from "@/lib/share/types";
import { readJsonBody } from "@/lib/share/http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function bearer(req: NextRequest): string | null {
  const h = req.headers.get("authorization");
  return h?.startsWith("Bearer ") ? h.slice(7).trim() : null;
}

/** The edit token, or the signed-in account that created the share. */
async function editor(req: NextRequest) {
  const token = bearer(req);
  const user = await getSessionUser();
  return (owner: { tokenHash: string; userId?: string }) =>
    tokenMatches(token, owner.tokenHash) || Boolean(user && owner.userId && owner.userId === user.id);
}

const notFound = () => NextResponse.json({ error: "Not found." }, { status: 404 });

/** PUT /api/share/:id  (Authorization: Bearer <token>) replaces the list. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const store = getShareStore();
  if (!store)
    return NextResponse.json({ error: "Sharing isn’t set up on this server yet." }, { status: 503 });
  if (!isShareId(id)) return notFound();

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const input = parseShareInput(body);
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });

  const share = await store.update(id, input, await editor(req));
  if (!share) return notFound();
  return NextResponse.json(
    { id: share.id, path: `/w/${share.id}`, count: share.items.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** DELETE /api/share/:id  (Authorization: Bearer <token>) stops sharing. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const store = getShareStore();
  if (!store)
    return NextResponse.json({ error: "Sharing isn’t set up on this server yet." }, { status: 503 });
  if (!isShareId(id)) return notFound();
  const ok = await store.remove(id, await editor(req));
  return ok ? new NextResponse(null, { status: 204 }) : notFound();
}
