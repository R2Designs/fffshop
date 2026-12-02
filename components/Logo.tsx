/** "fffshop" wordmark in Sora, a modern geometric sans. The brand is the word alone. */
export function Logo({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const word = { sm: "text-[28px]", md: "text-[34px]", lg: "text-5xl" }[size];
  return (
    <span
      className={`font-display text-primary leading-none font-bold tracking-[-0.05em] ${word} ${className}`}
    >
      fffshop
    </span>
  );
}
