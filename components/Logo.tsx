import { useId } from "react";

/*
 * Logo mark: a shopping cart leaning forward (skewed) with three speed lines
 * trailing behind it, its basket filled with a pink → lavender pastel gradient.
 */

const VIEWBOX = "0 0 52 40";
const SPEED = "M1 15h9M4 21h7M2 27h6";
const BASKET = "M17.2 11H43l-4 13H19.6z";
const FRAME = "M10 6h5.5l4 18.5h20l3.8-13.5H16.6";
const CART_TRANSFORM = "translate(9 0) skewX(-14)";

/** Raw SVG markup of the mark, for the favicon and OG image generators. */
export function logoMarkSvg(id = "vm"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" fill="none">
  <defs><linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EEA7B0"/><stop offset="1" stop-color="#C9B8EE"/></linearGradient></defs>
  <path d="${SPEED}" stroke="#E58E9B" stroke-width="2.6" stroke-linecap="round"/>
  <g transform="${CART_TRANSFORM}">
    <path d="${BASKET}" fill="url(#${id}-g)"/>
    <path d="${FRAME}" stroke="#222222" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="22" cy="31" r="2.8" fill="#222222"/>
    <circle cx="36.5" cy="31" r="2.8" fill="#222222"/>
  </g>
</svg>`;
}

/** The speeding-cart logo mark. Decorative by default. */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox={VIEWBOX}
      fill="none"
      className={`overflow-visible ${className ?? ""}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EEA7B0" />
          <stop offset="1" stopColor="#C9B8EE" />
        </linearGradient>
      </defs>
      {/* Speed lines get a little dash animation on hover (see .vista-logo in globals.css). */}
      <path className="vista-speed" d={SPEED} stroke="#E58E9B" strokeWidth="2.6" strokeLinecap="round" />
      <g className="vista-cart" transform={CART_TRANSFORM}>
        <path d={BASKET} fill={`url(#${id}-g)`} />
        <path d={FRAME} stroke="#222222" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="22" cy="31" r="2.8" fill="#222222" />
        <circle cx="36.5" cy="31" r="2.8" fill="#222222" />
      </g>
    </svg>
  );
}

/** "vista" wordmark in Sora, a modern geometric sans. */
export function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`font-display text-ink font-bold tracking-[-0.04em] ${className}`}>vista</span>;
}

/** Mark + wordmark lockup. */
export function Logo({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const mark = { sm: "h-9 w-[2.9rem]", md: "h-11 w-[3.6rem]", lg: "h-16 w-[5.2rem]" }[size];
  const word = { sm: "text-[26px]", md: "text-[32px]", lg: "text-5xl" }[size];
  return (
    <span className={`vista-logo inline-flex items-center gap-1.5 ${className}`}>
      <LogoMark className={mark} />
      <Wordmark className={`${word} leading-none`} />
    </span>
  );
}
