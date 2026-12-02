import Link from "next/link";

/** Site footer with the affiliate disclosure that networks look for. */
export function Footer() {
  return (
    <footer className="text-muted-ink bg-soft border-line relative z-10 mt-16 border-t px-4 pt-10 pb-28 text-center text-sm sm:pb-24">
      <p>goshopp may earn a commission when you buy through our links.</p>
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
