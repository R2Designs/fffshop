import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { HeartIcon, PageFrame } from "@/components/PageFrame";
import { formatINR } from "@/components/PriceTag";
import { isSampleListing } from "@/lib/sampleListing";
import { ProductGrid } from "@/components/ProductGrid";
import { savedToProduct } from "@/components/savedProduct";
import { getShareStore } from "@/lib/share";
import { isShareId } from "@/lib/share/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const loadShare = cache(async (id: string) => {
  if (!isShareId(id)) return null;
  return (await getShareStore()?.get(id)) ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const share = await loadShare((await params).id);
  if (!share) return { title: "Wishlist not found", robots: { index: false, follow: false } };
  const by = share.ownerName ? ` by ${share.ownerName}` : "";
  const description = `${share.items.length} ${share.items.length === 1 ? "thing" : "things"} on ${share.ownerName ? `${share.ownerName}’s` : "a"} goshopp wishlist.`;
  return {
    title: `${share.title}${by}`,
    description,
    // Shared lists are private-by-link: keep them out of search engines.
    robots: { index: false, follow: false },
    openGraph: { title: `${share.title}${by}`, description, type: "website" },
  };
}

export default async function SharedWishlistPage({ params }: Props) {
  const share = await loadShare((await params).id);
  if (!share) notFound();

  const products = share.items.map(savedToProduct);
  // Sample-catalogue prices are made up, so they don't count towards the total.
  const priced = share.items.filter((i) => !isSampleListing(i));
  const total = priced.reduce((sum, i) => sum + i.price, 0);
  const updated = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(share.updatedAt);

  return (
    <PageFrame
      action={
        <Link href="/" className="bg-primary rounded-full px-4 py-2.5 text-sm font-semibold text-white">
          Make your own list
        </Link>
      }
    >
      <section className="border-line relative z-10 rounded-[28px] border bg-white p-6 shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-9">
        <p className="text-muted-ink flex items-center gap-1.5 text-sm font-semibold">
          <HeartIcon /> {share.ownerName ? `A wishlist by ${share.ownerName}` : "A shared wishlist"}
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight break-words sm:text-4xl">
          {share.title}
        </h1>
        <p className="text-muted-ink mt-1.5">
          {share.items.length} {share.items.length === 1 ? "thing" : "things"} ·{" "}
          {priced.length > 0
            ? `${formatINR(total)}${priced.length < share.items.length ? "+" : ""} in all · `
            : ""}
          updated {updated}
        </p>
        <p className="text-muted-ink mt-4 max-w-2xl text-sm">
          Tap a product to open it on the store’s own site, where you can buy it. Prices are from when it was
          saved and may have changed. Tap the heart to add something to your own list.
        </p>
      </section>

      <div className="mt-10 pb-6">
        <ProductGrid products={products} query={`shared:${share.id}`} />
      </div>
    </PageFrame>
  );
}
