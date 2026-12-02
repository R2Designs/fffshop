import Link from "next/link";
import { Toile } from "@/components/Background";
import { LogoMark, Wordmark } from "@/components/Logo";

/** Shared frame for the trust pages (/about, /privacy). */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Toile />
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 pt-8">
        <Link href="/" aria-label="Vista home" className="flex items-end gap-1.5 rounded-lg">
          <LogoMark className="h-9 w-7" />
          <Wordmark className="text-3xl leading-none" />
        </Link>
        <Link
          href="/"
          className="rounded-full border border-lavande bg-white/55 px-4 py-1.5 text-sm backdrop-blur-md hover:bg-white/80"
        >
          Back to search
        </Link>
      </header>
      <main
        id="main"
        className="mx-auto mt-10 w-full max-w-3xl px-5 [&_a]:underline [&_a]:decoration-rose [&_a]:underline-offset-4 [&_h1]:font-serif [&_h1]:text-5xl [&_h1]:font-medium [&_h1]:italic [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-3xl [&_h2]:font-medium [&_li]:mt-2 [&_p]:mt-4 [&_p]:leading-relaxed [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6"
      >
        <article className="rounded-[32px] border border-white/70 bg-white/55 p-7 shadow-[0_24px_60px_-30px_rgba(46,42,51,0.35)] backdrop-blur-xl sm:p-12">
          {children}
        </article>
      </main>
    </div>
  );
}
