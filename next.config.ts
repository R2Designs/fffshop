import type { NextConfig } from "next";

/**
 * Retailer image CDNs that real providers are likely to return.
 * Mock data uses local SVG placeholders, so nothing here is needed offline.
 */
const retailerImageHosts = [
  "m.media-amazon.com",
  "images-eu.ssl-images-amazon.com",
  "*.flixcart.com",
  "images.meesho.com",
  "assets.ajio.com",
  "img.tatacliq.com",
  "*.nykaa.com",
  "*.nykaafashion.com",
  "cdn.zeptonow.com",
  "instamart-media-assets.swiggy.com",
  "media-assets.swiggy.com",
  "cdn.grofers.com",
  "media-ik.croma.com",
  "assets.myntassets.com",
  "*.pepperfry.com",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: retailerImageHosts.map((hostname) => ({ protocol: "https", hostname })),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
