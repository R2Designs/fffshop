#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing, which powers Copilot and ChatGPT's web results, plus Yandex,
 * Seznam, Naver and Yep) that goshopp's pages changed. Reads the live sitemap and submits every URL.
 *
 *   pnpm indexnow                      # submits https://www.goshopp.in
 *   SITE_URL=https://example.com pnpm indexnow
 *
 * The key file lives at public/<key>.txt so engines can verify the site owns the key.
 */
const KEY = "353838e7021d0f73890cfdb9dfddeab9";
const site = (process.env.SITE_URL ?? "https://www.goshopp.in").replace(/\/$/, "");
const host = new URL(site).host;

const sitemap = await fetch(`${site}/sitemap.xml`).then((r) => {
  if (!r.ok) throw new Error(`sitemap.xml returned ${r.status}`);
  return r.text();
});
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
urls.push(`${site}/llms.txt`, `${site}/llms-full.txt`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urls.length} URLs`);
if (res.status >= 400) {
  console.error(await res.text());
  process.exit(1);
}
