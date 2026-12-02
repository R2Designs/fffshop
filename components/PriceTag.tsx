const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function formatINR(n: number): string {
  return inr.format(n);
}

/** Frosted price pill; shows the MRP struck through when there's a discount. */
export function PriceTag({
  price,
  mrp,
  className = "",
  "aria-hidden": ariaHidden,
}: {
  price: number;
  mrp?: number;
  className?: string;
  "aria-hidden"?: boolean;
}) {
  const discounted = mrp !== undefined && mrp > price;
  return (
    <span
      aria-hidden={ariaHidden}
      className={`inline-flex items-baseline gap-1.5 rounded-full border border-white/70 bg-white/75 px-3 py-1 shadow-[0_4px_14px_-6px_rgba(46,42,51,0.25)] backdrop-blur-md ${className}`}
    >
      <span className="text-ink text-sm font-semibold">{formatINR(price)}</span>
      {discounted && (
        <s className="text-muted-ink text-[11px]">
          <span className="sr-only">was </span>
          {formatINR(mrp)}
        </s>
      )}
    </span>
  );
}
