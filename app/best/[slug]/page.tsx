import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PageFrame } from "@/components/PageFrame";
import { ProductGrid } from "@/components/ProductGrid";
import { StoreSearchLinks } from "@/components/StoreSearchLinks";
import { getGuide, GUIDES } from "@/lib/guides";
import { getGuidePicks } from "@/lib/guidePicks";
import { getMockProduct } from "@/lib/mockData";
import { getRetailer } from "@/lib/retailers";
import { SITE_URL } from "@/lib/site";

// Pre-render every guide at build time and refresh the picks daily.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  const path = `/best/${guide.slug}`;
  return {
    title: { absolute: `${guide.title} · goshopp` },
    description: guide.description,
    alternates: { canonical: path },
    openGraph: { title: guide.title, description: guide.description, url: path, type: "article" },
  };
}

const SECTION_NOTES: Record<string, string> = {
  premium: "Designer and luxury picks from premium stores.",
  everyday: "Well-made favourites from everyday stores.",
  budget: "The lowest-priced options we found.",
};

function searchHref(q: string) {
  return `/search?q=${encodeURIComponent(q)}`;
}

export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();

  const sections = await getGuidePicks(guide.query);
  const lower = guide.name.toLowerCase();
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  const url = `${SITE_URL}/best/${guide.slug}`;
  // Only real store listings go into structured data; sample catalogue items are never described as offers.
  const listed = sections.flatMap((s) => s.products).filter((p) => !getMockProduct(p.id));

  return (
    <PageFrame>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "goshopp", item: `${SITE_URL}/` },
                { "@type": "ListItem", position: 2, name: "Shopping guides", item: `${SITE_URL}/best` },
                { "@type": "ListItem", position: 3, name: guide.name, item: url },
              ],
            },
            {
              "@type": "WebPage",
              "@id": `${url}#webpage`,
              url,
              name: `Best ${lower} in India`,
              description: guide.description,
              inLanguage: "en-IN",
              isPartOf: { "@id": `${SITE_URL}/#website` },
              about: { "@type": "Thing", name: guide.name },
              audience: { "@type": "Audience", geographicArea: { "@type": "Country", name: "India" } },
              ...(listed.length ? { mainEntity: { "@id": `${url}#picks` } } : {}),
            },
            {
              "@type": "FAQPage",
              "@id": `${url}#faq`,
              mainEntity: guide.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
            ...(listed.length
              ? [
                  {
                    "@type": "ItemList",
                    "@id": `${url}#picks`,
                    name: `Best ${lower} in India: picks from luxury, everyday and budget stores`,
                    numberOfItems: listed.length,
                    itemListElement: listed.map((p, i) => ({
                      "@type": "ListItem",
                      position: i + 1,
                      item: {
                        "@type": "Product",
                        name: p.title,
                        ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
                        image: p.imageUrl,
                        offers: {
                          "@type": "Offer",
                          price: p.price,
                          priceCurrency: "INR",
                          url: p.productUrl,
                          seller: { "@type": "Organization", name: getRetailer(p.retailerId)?.name },
                        },
                      },
                    })),
                  },
                ]
              : []),
          ],
        }}
      />

      <section className="border-line relative z-10 rounded-[28px] border bg-white p-6 shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-9">
        <nav aria-label="Breadcrumb" className="text-muted-ink text-sm">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-ink underline-offset-4 hover:underline">
                goshopp
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/best" className="hover:text-ink underline-offset-4 hover:underline">
                Shopping guides
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-ink font-semibold">
              {guide.name}
            </li>
          </ol>
        </nav>
        <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Best {lower} in India
        </h1>
        <p className="text-muted-ink mt-4 max-w-3xl text-base leading-relaxed sm:text-lg">{guide.intro}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={searchHref(guide.query)}
            className="bg-primary rounded-full px-5 py-3 text-sm font-semibold text-white"
          >
            Search all {lower}
          </Link>
          <a
            href="#guide"
            className="hover:bg-soft border-line rounded-full border px-5 py-3 text-sm font-semibold"
          >
            Read the buying guide
          </a>
        </div>
      </section>

      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`picks-${s.id}`} className="mt-12">
          <h2 id={`picks-${s.id}`} className="text-2xl font-bold tracking-tight">
            {s.title}
          </h2>
          <p className="text-muted-ink mt-1 mb-6 text-sm">{SECTION_NOTES[s.id]}</p>
          <ProductGrid products={s.products} query={guide.query} layoutScope={`guide-${s.id}`} />
        </section>
      ))}

      <StoreSearchLinks query={guide.query} className="mt-12" />

      <div className="mx-auto mt-16 max-w-3xl pb-6">
        <section id="guide" aria-labelledby="look-for" className="scroll-mt-28">
          <h2 id="look-for" className="text-2xl font-bold tracking-tight sm:text-3xl">
            How to choose {lower}
          </h2>
          <dl className="mt-6 space-y-6">
            {guide.lookFor.map((t) => (
              <div key={t.title}>
                <dt className="text-lg font-semibold">{t.title}</dt>
                <dd className="text-muted-ink mt-1.5 leading-relaxed">{t.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="prices" className="mt-14">
          <h2 id="prices" className="text-2xl font-bold tracking-tight sm:text-3xl">
            What to expect to pay
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {(
              [
                ["Budget", guide.priceBands.budget, "var(--pistache)"],
                ["Everyday", guide.priceBands.everyday, "var(--bleu-poudre)"],
                ["Premium", guide.priceBands.premium, "var(--lavande)"],
              ] as const
            ).map(([label, text, tint]) => (
              <li key={label} className="rounded-2xl p-5" style={{ background: tint }}>
                <p className="font-semibold">{label}</p>
                <p className="text-ink/80 mt-1.5 text-sm leading-relaxed">{text}</p>
              </li>
            ))}
          </ul>
          <p className="text-muted-ink mt-4 text-sm">
            These are rough ranges to help you plan. Stores change prices often, so the store’s own page is
            always the final word.
          </p>
        </section>

        <section aria-labelledby="faq" className="mt-14">
          <h2 id="faq" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Questions people ask
          </h2>
          <div className="mt-6 space-y-3">
            {guide.faqs.map((f) => (
              <details key={f.q} className="border-line group rounded-2xl border bg-white p-5">
                <summary className="cursor-pointer list-none font-semibold">
                  {f.q}
                  <span
                    aria-hidden
                    className="text-muted-ink float-right transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="text-muted-ink mt-3 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="popular" className="mt-14">
          <h2 id="popular" className="text-2xl font-bold tracking-tight">
            Popular searches
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {guide.popular.map((q) => (
              <li key={q}>
                <Link
                  href={searchHref(q)}
                  className="border-line hover:bg-soft inline-block rounded-full border bg-white px-4 py-2 text-sm font-semibold"
                >
                  {q}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="more" className="mt-14">
          <h2 id="more" className="text-2xl font-bold tracking-tight">
            More shopping guides
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/best/${g.slug}`}
                  className="bg-soft hover:bg-line inline-block rounded-full px-4 py-2 text-sm font-semibold"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-muted-ink mt-14 text-sm">
          goshopp may earn a commission when you buy through links on this page. It never changes the order
          you see or the price you pay.{" "}
          <Link href="/about" className="underline underline-offset-4">
            How goshopp works
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}
