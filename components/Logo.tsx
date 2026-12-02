import { useId } from "react";

/**
 * Raw SVG markup for the logo mark: a slim Haussmann arched window with a thin
 * mullion and a blush → butter sunrise inside. Shared with the favicon and OG
 * image generators so the mark stays identical everywhere.
 */
export function logoMarkSvg(id = "vm"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 64" fill="none">
  <defs>
    <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F6D6D6"/>
      <stop offset="0.55" stop-color="#F9DFCF"/>
      <stop offset="1" stop-color="#F8EBC4"/>
    </linearGradient>
    <radialGradient id="${id}-sun" cx="0.5" cy="1" r="0.5">
      <stop offset="0" stop-color="#F8EBC4"/>
      <stop offset="0.6" stop-color="#F3C9B6"/>
      <stop offset="1" stop-color="#E8A9A9" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${id}-arch"><path d="M8 60V25a16 16 0 0 1 32 0v35z"/></clipPath>
  </defs>
  <g clip-path="url(#${id}-arch)">
    <rect x="0" y="0" width="48" height="64" fill="url(#${id}-sky)"/>
    <circle cx="24" cy="60" r="15" fill="url(#${id}-sun)"/>
    <circle cx="24" cy="60" r="7.5" fill="#F8EBC4"/>
  </g>
  <path d="M8 60V25a16 16 0 0 1 32 0v35" stroke="#2E2A33" stroke-width="1.6"/>
  <path d="M24 9v51M8 40h32" stroke="#2E2A33" stroke-width="0.9" stroke-opacity="0.7"/>
  <path d="M4 60.5h40" stroke="#2E2A33" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;
}

/** The arched-window logo mark. Decorative by default. */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 48 64"
      fill="none"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6D6D6" />
          <stop offset="0.55" stopColor="#F9DFCF" />
          <stop offset="1" stopColor="#F8EBC4" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="1" r="0.5">
          <stop offset="0" stopColor="#F8EBC4" />
          <stop offset="0.6" stopColor="#F3C9B6" />
          <stop offset="1" stopColor="#E8A9A9" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-arch`}>
          <path d="M8 60V25a16 16 0 0 1 32 0v35z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-arch)`}>
        <rect x="0" y="0" width="48" height="64" fill={`url(#${id}-sky)`} />
        <circle cx="24" cy="60" r="15" fill={`url(#${id}-sun)`} />
        <circle cx="24" cy="60" r="7.5" fill="#F8EBC4" />
      </g>
      <path d="M8 60V25a16 16 0 0 1 32 0v35" stroke="#2E2A33" strokeWidth="1.6" />
      <path d="M24 9v51M8 40h32" stroke="#2E2A33" strokeWidth="0.9" strokeOpacity="0.7" />
      <path d="M4 60.5h40" stroke="#2E2A33" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** "Vista" wordmark in italic Cormorant Garamond with widened tracking. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-serif font-semibold italic tracking-[0.06em] text-ink ${className}`}>
      Vista
    </span>
  );
}

/** Mark + wordmark lockup. */
export function Logo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const mark = { sm: "h-8 w-6", md: "h-12 w-9", lg: "h-20 w-[3.75rem]" }[size];
  const word = { sm: "text-2xl", md: "text-4xl", lg: "text-6xl" }[size];
  return (
    <span className={`inline-flex items-end gap-2 ${className}`}>
      <LogoMark className={mark} />
      <Wordmark className={`${word} leading-none`} />
    </span>
  );
}
