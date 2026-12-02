import Link from "next/link";

/** Site footer with the affiliate disclosure that networks look for. */
export function Footer() {
  return (
    <footer className="relative z-10 mt-auto px-4 pb-28 pt-12 text-center text-sm text-muted-ink sm:pb-24">
      <p>Vista may earn a commission when you buy through our links.</p>
      <nav aria-label="Footer" className="mt-2 flex justify-center gap-5">
        <Link href="/about" className="rounded underline-offset-4 hover:underline">
          About
        </Link>
        <Link href="/privacy" className="rounded underline-offset-4 hover:underline">
          Privacy
        </Link>
      </nav>
    </footer>
  );
}
