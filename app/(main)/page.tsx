import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const DESCRIPTION =
  "goshopp is a free product search for India: one search compares products from Amazon, Flipkart, Myntra, Croma, Tata CLiQ Luxury and more, with luxury, everyday and budget picks side by side.";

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
            description: DESCRIPTION,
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
            description: DESCRIPTION,
            areaServed: { "@type": "Country", name: "India" },
          },
        ],
      }}
    />
  );
}
