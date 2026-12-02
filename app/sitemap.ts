import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const site = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/best`, changeFrequency: "weekly", priority: 0.8 },
    ...GUIDES.map((g) => ({
      url: `${site}/best/${g.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    { url: `${site}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
