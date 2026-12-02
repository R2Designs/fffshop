/**
 * The bento rhythm. Sizes and shapes repeat in a deliberate 10-step cycle
 * (never random per tile); the very first result gets a 2×2 hero tile.
 */

export type TileShape = "round" | "arch" | "pill";
export type TileSize = "1x1" | "1x2" | "2x1" | "2x2";

const CYCLE: { size: TileSize; shape: TileShape }[] = [
  { size: "1x1", shape: "round" },
  { size: "1x2", shape: "arch" },
  { size: "1x1", shape: "round" },
  { size: "2x1", shape: "round" },
  { size: "1x1", shape: "round" },
  { size: "1x2", shape: "pill" },
  { size: "1x1", shape: "arch" },
  { size: "1x1", shape: "round" },
  { size: "2x1", shape: "round" },
  { size: "1x1", shape: "round" },
];

export function tileLayout(index: number, hero: boolean) {
  if (hero && index === 0) return { size: "2x2" as TileSize, shape: "round" as TileShape };
  return CYCLE[(hero ? index - 1 : index) % CYCLE.length];
}

export const SIZE_CLASS: Record<TileSize, string> = {
  "1x1": "",
  "1x2": "row-span-2",
  "2x1": "col-span-2",
  "2x2": "col-span-2 row-span-2",
};

export const SHAPE_CLASS: Record<TileShape, string> = {
  round: "rounded-[24px]",
  arch: "rounded-t-[999px] rounded-b-[24px]",
  pill: "rounded-[999px]",
};

/** Shared grid classes: dense auto-flow with fixed row heights (no layout shift). */
export const GRID_CLASS =
  "grid grid-flow-row-dense grid-cols-2 auto-rows-[220px] gap-3 sm:gap-4 md:grid-cols-3 md:auto-rows-[240px] lg:grid-cols-4 2xl:grid-cols-5";
