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
        title: "Something unique",
        products: [...premium].sort((a, b) => score(b) - score(a) || b.price - a.price),
      },
    ];
  }

  if (mode === "budget") {
    return [
      {
        id: "budget",
        title: "Lowest price first",
        products: [...products].sort((a, b) => a.price - b.price),
      },
    ];
  }

  // "all": three tiers, each with its own ordering.
  return [
    {
      id: "premium",
      title: "Something special",
      products: [...premium].sort((a, b) => score(b) - score(a) || b.price - a.price),
    },
    {
      id: "everyday",
      title: "Everyday picks",
      products: products
        .filter((p) => p.tier === "everyday")
        .sort((a, b) => score(b) - score(a) || a.price - b.price),
    },
    {
      id: "budget",
      title: "Best deals",
      products: products.filter((p) => p.tier === "budget").sort((a, b) => a.price - b.price),
    },
  ].filter((s) => s.products.length > 0);
}
