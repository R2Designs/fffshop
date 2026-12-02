import Link from "next/link";
import { Logo } from "./Logo";

/** Simple sticky header + pastel band for standalone pages (/saved, shared lists). */
export function PageFrame({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-40 bg-white/90 shadow-[0_1px_0_#ebebeb] backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1760px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-10">
          <Link href="/" aria-label="goshopp home" className="shrink-0 rounded-xl">
            <Logo size="sm" />
          </Link>
          {action ?? (
            <Link href="/" className="hover:bg-soft rounded-full px-4 py-2.5 text-sm font-semibold">
              Back to search
            </Link>
          )}
        </div>
      </header>
      <div aria-hidden className="goshopp-gradient h-32 opacity-60 sm:h-40" />
      <main id="main" className="mx-auto -mt-20 w-full max-w-[1760px] flex-1 px-4 sm:-mt-24 sm:px-6 lg:px-10">
        {children}
      </main>
    </div>
  );
}

export function HeartIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="#EEA7B0"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
    </svg>
  );
}
