import { CATEGORY_ICONS } from "@/lib/categories";

/**
 * Locally generated pastel placeholder images for mock products:
 *   /ph/<category>-<0..5>.svg
 * A soft two-colour gradient, a halo, and a simple line icon of the category.
 * Nothing external, so the mock catalogue works fully offline.
 */

const PALETTES: [string, string][] = [
  ["#F6D6D6", "#F8EBC4"], // blush → beurre
  ["#DCD3F0", "#CFE1F2"], // lavande → bleu poudre
  ["#D5E6D3", "#F8EBC4"], // pistache → beurre
  ["#CFE1F2", "#F6D6D6"], // bleu poudre → blush
  ["#F8EBC4", "#DCD3F0"], // beurre → lavande
  ["#F6D6D6", "#D5E6D3"], // blush → pistache
];

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^([a-z-]+)-(\d)\.svg$/.exec(file);
  const category = m?.[1] ?? "default";
  const [from, to] = PALETTES[Number(m?.[2] ?? 0) % PALETTES.length];
  const icon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] ?? CATEGORY_ICONS.default;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>
    <radialGradient id="h" cx="0.5" cy="0.45" r="0.45"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="300" cy="275" r="230" fill="url(#h)"/>
  <ellipse cx="300" cy="420" rx="110" ry="12" fill="#222222" opacity="0.05"/>
  <g transform="translate(210 195) scale(7.5)" fill="none" stroke="#222222" stroke-opacity="0.55" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
