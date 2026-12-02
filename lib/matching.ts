import type { Category } from "./retailers";
import type { Product } from "./types";

/** Lower-case, strip accents and punctuation, collapse whitespace. */
export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "for",
  "with",
  "and",
  "of",
  "in",
  "to",
  "that",
  "feels",
  "like",
  "my",
  "some",
]);

export function tokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .filter((t) => t && !STOPWORDS.has(t));
}

/** Simple synonyms per category, so "tea kettle" or "trainers" still match. */
export const SYNONYMS: Record<Category, string[]> = {
  kettle: ["kettle", "electric kettle", "tea kettle", "water kettle", "gooseneck"],
  sneakers: ["sneakers", "sneaker", "trainers", "shoes", "shoe", "kicks"],
  perfume: ["perfume", "fragrance", "scent", "eau de parfum", "edp", "edt", "cologne", "attar", "parfum"],
  "table-lamp": ["table lamp", "lamp", "desk lamp", "study lamp", "night lamp", "bedside lamp"],
  headphones: ["headphones", "headphone", "earphones", "headset", "earbuds", "airpods", "noise cancelling"],
  "linen-shirt": ["linen shirt", "linen", "shirt", "overshirt"],
  handbag: ["handbag", "bag", "purse", "tote", "sling bag", "crossbody", "satchel"],
  "coffee-maker": [
    "coffee maker",
    "coffee machine",
    "espresso",
    "french press",
    "coffee",
    "pour over",
    "moka pot",
  ],
};

/** Optimal-string-alignment distance (Levenshtein + adjacent transpositions). */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

/** Typo tolerance grows with word length: 0 for ≤3 chars, 1 for ≤6, else 2. */
export function fuzzyEq(a: string, b: string): boolean {
  if (a === b) return true;
  const len = Math.min(a.length, b.length);
  const allowed = len <= 3 ? 0 : len <= 6 ? 1 : 2;
  if (allowed === 0) return false;
  // Allow simple plurals ("lamps" → "lamp").
  if (a.replace(/e?s$/, "") === b.replace(/e?s$/, "")) return true;
  return editDistance(a, b) <= allowed;
}

/** Which categories does this query point at (exact phrase or fuzzy word match)? */
export function queryCategories(q: string): Set<Category> {
  const nq = normalize(q);
  const qt = tokens(q);
  const hits = new Set<Category>();
  for (const [cat, terms] of Object.entries(SYNONYMS) as [Category, string[]][]) {
    for (const term of terms) {
      if (` ${nq} `.includes(` ${term} `)) {
        hits.add(cat);
        break;
      }
      const tt = term.split(" ");
      // Multi-word synonyms need every word to fuzzy-match; single words fuzzy-match one token.
      if (tt.every((w) => qt.some((t) => fuzzyEq(t, w)))) {
        hits.add(cat);
        break;
      }
    }
  }
  return hits;
}

/**
 * Relevance of `p` for the query: 0 means no match.
 * A category hit scores 1; each query word found in the title or brand adds 0.5.
 */
export function relevance(p: Product, q: string, cats = queryCategories(q)): number {
  const qt = tokens(q);
  if (qt.length === 0) return 0;
  const words = tokens(`${p.title} ${p.brand ?? ""}`);
  const wordHits = qt.filter((t) => words.some((w) => fuzzyEq(t, w))).length;
  const catHit = p.category && cats.has(p.category as Category) ? 1 : 0;
  if (!catHit && wordHits < qt.length) return 0; // no category → every word must match
  return catHit + wordHits * 0.5;
}
