import Link from "next/link";
import { Logo } from "@/components/Logo";

/** Shared frame for the trust pages (/about, /privacy). */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-40 bg-white/90 shadow-[0_1px_0_#ebebeb] backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1760px] items-center justify-between px-4 sm:px-6 lg:h-20 lg:px-10">
          <Link href="/" aria-label="fffshop home" className="rounded-xl">
            <Logo size="sm" />
          </Link>
          <Link href="/" className="hover:bg-soft rounded-full px-4 py-2.5 text-sm font-semibold">
            Back to search
          </Link>
        </div>
      </header>
      <div aria-hidden className="fffshop-gradient h-40 opacity-60 sm:h-52" />
      <main
        id="main"
        className="relative mx-auto -mt-24 w-full max-w-3xl px-4 sm:-mt-32 sm:px-6 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-4xl [&_h1]:font-extrabold [&_h1]:tracking-tight sm:[&_h1]:text-5xl [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_li]:mt-2 [&_p]:mt-4 [&_p]:leading-relaxed [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6"
      >
        <article className="border-line rounded-[28px] border bg-white p-7 shadow-[0_16px_48px_-20px_rgba(0,0,0,0.2)] sm:p-12">
          {children}
        </article>
      </main>
    </div>
  );
}
