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

/** 24×24 line icons, drawn with a single stroke colour. */
const ICONS: Record<string, string> = {
  kettle:
    '<path d="M6 20h12l-1.2-8.5a4.8 4.8 0 0 0-9.6 0z"/><path d="M9.5 6.6h5M12 4.6v2"/><path d="M17 11c3 .3 3 6-.4 6.3"/><path d="M7.4 12 4.5 9.5"/>',
  sneakers:
    '<path d="M2.5 15.5c0-3 1-5.5 2.6-6.5l3 2.8 4-.8 4.6 2.8 4 .9c1 .6 1 2.8 0 3.3H3.6c-.7 0-1.1-.9-1.1-2.5z"/><path d="M9 12.5l1 1.2M11 12l1 1.2M13 12.3l1 1.2M3 16.5h18"/>',
  perfume:
    '<rect x="6.5" y="10" width="11" height="10.5" rx="2.5"/><path d="M10 7h4v3h-4zM9 4h6v3H9z"/><path d="M9 14h6"/>',
  "table-lamp": '<path d="M8 4h8l3.2 8H4.8z"/><path d="M12 12v7M8.5 20.2h7"/>',
  headphones:
    '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6.5" rx="1.6"/><rect x="17" y="14" width="4" height="6.5" rx="1.6"/>',
  "linen-shirt":
    '<path d="M8.5 3.5 12 6l3.5-2.5 5 2.8-1.8 3.9-2.2-.9V21h-9V9.3l-2.2.9-1.8-3.9z"/><path d="M12 6v15M10 6.8l2 1.6 2-1.6"/>',
  handbag: '<path d="M5 9h14l-1.2 11.5H6.2z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  "coffee-maker":
    '<path d="M6 3h12v4H6z"/><path d="M7 7l2 4h6l2-4"/><path d="M8.5 13.5h7v3.2a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3z"/><path d="M15.5 14.5h1.2a1.4 1.4 0 0 1 0 2.8h-1.2M5 21.2h14"/>',
  default: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
};

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^([a-z-]+)-(\d)\.svg$/.exec(file);
  const category = m?.[1] ?? "default";
  const [from, to] = PALETTES[Number(m?.[2] ?? 0) % PALETTES.length];
  const icon = ICONS[category] ?? ICONS.default;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>
    <radialGradient id="h" cx="0.5" cy="0.45" r="0.45"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="300" cy="275" r="230" fill="url(#h)"/>
  <ellipse cx="300" cy="470" rx="140" ry="14" fill="#2E2A33" opacity="0.06"/>
  <g transform="translate(180 150) scale(10)" fill="none" stroke="#2E2A33" stroke-opacity="0.72" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
