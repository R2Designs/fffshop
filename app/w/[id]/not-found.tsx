import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";

export default function SharedWishlistNotFound() {
  return (
    <PageFrame>
      <section className="border-line relative z-10 mx-auto max-w-xl rounded-[28px] border bg-white p-8 text-center shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-12">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          This list isn’t shared any more.
        </h1>
        <p className="text-muted-ink mt-3">
          The link may be mistyped, or its owner stopped sharing it. Ask them for a fresh link?
        </p>
        <Link
          href="/"
          className="bg-primary mt-6 inline-block rounded-full px-5 py-3 text-sm font-semibold text-white"
        >
          Search fffshop
        </Link>
      </section>
    </PageFrame>
  );
}
