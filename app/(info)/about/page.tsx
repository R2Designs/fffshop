import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "Vista is a calm, beautiful way to search products across India's favourite stores.",
};

export default function AboutPage() {
  return (
    <>
      <p lang="fr" className="text-muted-ink !mt-0 font-serif text-xl italic">
        À propos
      </p>
      <h1>About Vista</h1>
      <p>
        Vista is like a search engine, but only for things you can buy. Type what you’re looking for (a
        kettle, a linen shirt, a perfume that feels like Paris) and Vista gathers options from many Indian
        stores in one calm place: luxury boutiques, everyday and quick-commerce shops, and budget favourites.
      </p>
      <p>
        When something catches your eye, Vista opens that product on the store’s own website, where you buy
        it. We never handle checkout, payments or your delivery details.
      </p>

      <h2>How we make money</h2>
      <p>
        Vista may earn a commission when you buy through our links. Stores and affiliate networks (such as
        Amazon Associates, Flipkart Affiliate and Cuelinks) pay us a small share of some sales. You pay the
        same price either way.
      </p>
      <p>
        Commissions never decide the order you see. Results are sorted by the mode you pick: curation for
        “Something Unique”, price for “Budget”, and both for “All”.
      </p>

      <h2>Where the products come from</h2>
      <p>
        Product information comes only from stores’ official APIs and affiliate product feeds. We don’t scrape
        websites, get around logins or rate limits, or ignore a site’s rules. Prices and availability can
        change, so the store’s page is always the final word.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, corrections, or a store you’d like to see? Write to us at the address listed on our{" "}
        <Link href="/privacy">privacy page</Link>.
      </p>
    </>
  );
}
