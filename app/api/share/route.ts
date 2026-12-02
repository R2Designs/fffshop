import { NextResponse, type NextRequest } from "next/server";
import { LRUCache, singleton } from "@/lib/cache";
import { getSessionUser } from "@/lib/auth-server";
import { getShareStore, newEditToken } from "@/lib/share";
import { clientIp, readJsonBody } from "@/lib/share/http";
import { parseShareInput } from "@/lib/share/types";

export const dynamic = "force-dynamic";

/** Per-IP: at most 20 new shares an hour (best effort; memory is per instance). */
const creates = singleton("shareCreates", () => new LRUCache<number>(10_000, 60 * 60 * 1000));

/**
 * POST /api/share  { title, ownerName?, items: SavedProduct[] }
 * → 201 { id, token, path }. Keep `token` to update or delete the share later.
 */
export async function POST(req: NextRequest) {
  const store = getShareStore();
  if (!store)
    return NextResponse.json({ error: "Sharing isn’t set up on this server yet." }, { status: 503 });

  const ip = clientIp(req);
  const count = creates.get(ip) ?? 0;
  if (count >= 20) return NextResponse.json({ error: "Too many shares. Try again later." }, { status: 429 });

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const input = parseShareInput(body);
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });

  const { token, hash } = newEditToken();
  const user = await getSessionUser();
  const share = await store.create(input, { tokenHash: hash, userId: user?.id });
  creates.set(ip, count + 1);
  return NextResponse.json(
    { id: share.id, token, path: `/w/${share.id}`, count: share.items.length },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
