import type { Category } from "./retailers";

/** 24×24 line icons per category (shared by the category bar and placeholder images). */
export const CATEGORY_ICONS: Record<Category | "default", string> = {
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

/** The category bar: label, the query it runs, and a pastel tint. */
export const CATEGORY_BAR: { id: Category; label: string; query: string; tint: string }[] = [
  { id: "kettle", label: "Kettles", query: "kettle", tint: "var(--blush)" },
  { id: "sneakers", label: "Sneakers", query: "sneakers", tint: "var(--lavande)" },
  { id: "perfume", label: "Perfume", query: "perfume", tint: "var(--pistache)" },
  { id: "table-lamp", label: "Lamps", query: "table lamp", tint: "var(--beurre)" },
  { id: "headphones", label: "Headphones", query: "headphones", tint: "var(--bleu-poudre)" },
  { id: "linen-shirt", label: "Linen", query: "linen shirt", tint: "var(--blush)" },
  { id: "handbag", label: "Bags", query: "handbag", tint: "var(--lavande)" },
  { id: "coffee-maker", label: "Coffee", query: "coffee maker", tint: "var(--pistache)" },
];
