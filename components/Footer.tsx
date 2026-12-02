import Link from "next/link";
import { GUIDES } from "@/lib/guides";

/** Site footer: shopping-guide links and the affiliate disclosure that networks look for. */
export function Footer() {
  return (
    <footer className="text-muted-ink bg-soft border-line relative z-10 mt-16 border-t px-4 pt-10 pb-28 text-center text-sm sm:pb-24">
      <nav aria-label="Shopping guides" className="mx-auto max-w-3xl">
        <p className="text-ink font-semibold">
          <Link href="/best" className="rounded underline-offset-4 hover:underline">
            Shopping guides
          </Link>
        </p>
        <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1.5">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link href={`/best/${g.slug}`} className="rounded underline-offset-4 hover:underline">
                {g.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-6">goshopp may earn a commission when you buy through our links.</p>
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
