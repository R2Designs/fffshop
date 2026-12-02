import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const site = SITE_URL;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/go/", "/api/", "/w/", "/saved"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
