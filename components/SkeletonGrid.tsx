import { GRID_CLASS, SHAPE_CLASS, SIZE_CLASS, tileLayout } from "./tileLayout";

/** Pastel shimmer placeholders in the same bento rhythm as the real grid. */
export function SkeletonGrid({ count = 12 }: { count?: number }) {
  return (
    <div aria-hidden className="space-y-6">
      <div className="vista-shimmer h-8 w-48 rounded-full" />
      <ul className={GRID_CLASS}>
        {Array.from({ length: count }, (_, i) => {
          const { size, shape } = tileLayout(i, true);
          return (
            <li key={i} className={`flex flex-col ${SIZE_CLASS[size]}`}>
              <div className={`vista-shimmer min-h-0 flex-1 ${SHAPE_CLASS[shape]}`} />
              <div className="vista-shimmer mt-2 h-4 w-2/3 rounded-full" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
