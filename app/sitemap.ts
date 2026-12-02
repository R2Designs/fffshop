import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const site = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/privacy"].map((path) => ({
    url: `${site}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.4,
  }));
}
