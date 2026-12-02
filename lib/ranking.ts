import { normalize, tokens } from "./matching";
import type { Mode, Product, ResultSection } from "./types";

/** Jaccard similarity of two titles' word sets. */
function titleSimilarity(a: string, b: string): number {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

/**
 * Remove duplicates: same brand + similar title (Jaccard ≥ 0.8) is treated as
 * the same item listed at several stores, and only the cheapest listing is kept.
 */
export function dedupe(products: Product[]): Product[] {
  const byBrand = new Map<string, Product[]>();
  for (const p of products) {
    const key = normalize(p.brand ?? "");
    const kept = byBrand.get(key) ?? [];
    const twin = kept.findIndex((k) => titleSimilarity(k.title, p.title) >= 0.8);
    if (twin === -1) kept.push(p);
    else if (p.price < kept[twin].price) kept[twin] = p;
    byBrand.set(key, kept);
  }
  return [...byBrand.values()].flat();
}

const score = (p: Product) => p.curatedScore ?? 0;

/** Turn a flat product list into the sections for a mode. */
export function rank(products: Product[], mode: Mode): ResultSection[] {
  const premium = products.filter((p) => p.tier === "premium");

  if (mode === "unique") {
    return [
      {
        id: "unique",
        title: "Pièces Uniques",
        products: [...premium].sort((a, b) => score(b) - score(a) || b.price - a.price),
      },
    ];
  }

  if (mode === "budget") {
    return [
      {
        id: "budget",
        title: "Du moins cher au plus cher",
        products: [...products].sort((a, b) => a.price - b.price),
      },
    ];
  }

  // "all": three tiers, each with its own ordering.
  return [
    {
      id: "premium",
      title: "La Sélection",
      products: [...premium].sort((a, b) => score(b) - score(a) || b.price - a.price),
    },
    {
      id: "everyday",
      title: "L'Essentiel",
      products: products
        .filter((p) => p.tier === "everyday")
        .sort((a, b) => score(b) - score(a) || a.price - b.price),
    },
    {
      id: "budget",
      title: "Les Bonnes Affaires",
      products: products.filter((p) => p.tier === "budget").sort((a, b) => a.price - b.price),
    },
  ].filter((s) => s.products.length > 0);
}

/**
 * Paginate across sections in display order. Page 2 continues where page 1
 * stopped, so the client can append sections by id.
 */
export function paginate(sections: ResultSection[], page: number, pageSize: number) {
  const total = sections.reduce((n, s) => n + s.products.length, 0);
  let skip = (page - 1) * pageSize;
  let take = pageSize;
  const out: ResultSection[] = [];
  for (const s of sections) {
    if (take <= 0) break;
    if (skip >= s.products.length) {
      skip -= s.products.length;
      continue;
    }
    const slice = s.products.slice(skip, skip + take);
    skip = 0;
    take -= slice.length;
    out.push({ ...s, products: slice });
  }
  return { sections: out, total, hasMore: page * pageSize < total };
}
