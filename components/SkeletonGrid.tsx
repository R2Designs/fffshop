import { GRID_CLASS } from "./ProductGrid";

/** Shimmering placeholder cards while results load. */
export function SkeletonGrid({ count = 12, heading = true }: { count?: number; heading?: boolean }) {
  return (
    <div aria-hidden className="space-y-6">
      {heading && <div className="goshopp-shimmer h-7 w-56 rounded-lg" />}
      <ul className={GRID_CLASS}>
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <div
              className="goshopp-shimmer aspect-square rounded-2xl"
              style={{ animationDelay: `${i * 60}ms` }}
            />
            <div className="goshopp-shimmer mt-3 h-4 w-4/5 rounded-md" />
            <div className="goshopp-shimmer mt-2 h-3.5 w-1/2 rounded-md" />
            <div className="goshopp-shimmer mt-2 h-4 w-1/3 rounded-md" />
          </li>
        ))}
      </ul>
    </div>
  );
}
