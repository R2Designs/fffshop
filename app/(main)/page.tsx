import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// The landing view is rendered by <Shell> in app/(main)/layout.tsx; this page adds the site's structured data.
export default function Home() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: "goshopp",
            url: `${SITE_URL}/`,
            inLanguage: "en-IN",
            publisher: { "@id": `${SITE_URL}/#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@type": "Organization",
            "@id": `${SITE_URL}/#organization`,
            name: "goshopp",
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/apple-icon`,
            description:
              "Shopping search for India that compares luxury, everyday and budget picks for the same product across stores.",
            areaServed: { "@type": "Country", name: "India" },
          },
        ],
      }}
    />
  );
}
