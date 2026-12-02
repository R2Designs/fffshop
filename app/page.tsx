import { Logo } from "@/components/Logo";
import { Rooftops } from "@/components/Background";

// Phase 1 placeholder: replaced by the search shell in phase 2.
export default function Home() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24">
      <Logo size="lg" />
      <h1 className="font-serif text-5xl">Search for your product</h1>
      <Rooftops className="fixed bottom-0 left-0 -z-10 h-[38vh] opacity-15" />
    </main>
  );
}
