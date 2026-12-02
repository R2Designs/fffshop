import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_ICONS } from "@/lib/categories";
import { JsonLd } from "@/components/JsonLd";
import { PageFrame } from "@/components/PageFrame";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shopping guides: the best products in India, compared",
  description:
    "Buying guides for kettles, sneakers, perfumes, lamps, headphones, linen shirts, handbags and coffee makers, with picks from luxury, everyday and budget stores.",
  alternates: { canonical: "/best" },
};

const TINTS = ["var(--blush)", "var(--lavande)", "var(--pistache)", "var(--beurre)", "var(--bleu-poudre)"];

export default function GuidesIndex() {
  return (
    <PageFrame>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: GUIDES.map((g, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `Best ${g.name.toLowerCase()} in India`,
            url: `${SITE_URL}/best/${g.slug}`,
          })),
        }}
      />
      <section className="border-line relative z-10 rounded-[28px] border bg-white p-6 shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-9">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Shopping guides</h1>
        <p className="text-muted-ink mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">
          Short, practical guides to buying well in India, each with picks from luxury, everyday and budget
          stores side by side. Pick a category, or search for anything from the home page.
        </p>
      </section>

      <ul className="mt-10 grid gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-4">
        {GUIDES.map((g, i) => (
          <li key={g.slug}>
            <Link
              href={`/best/${g.slug}`}
              className="border-line block h-full rounded-3xl border bg-white p-6 transition-shadow hover:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.3)]"
            >
              <span
                aria-hidden
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ background: TINTS[i % TINTS.length] }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dangerouslySetInnerHTML={{ __html: CATEGORY_ICONS[g.category] }}
                />
              </span>
              <h2 className="mt-4 text-lg font-bold tracking-tight">Best {g.name.toLowerCase()}</h2>
              <p className="text-muted-ink mt-1.5 line-clamp-3 text-sm leading-relaxed">{g.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}
