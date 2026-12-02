import type { Metadata } from "next";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim();
  return {
    title: query ? `${query}: compare across stores` : "Search",
    robots: { index: false, follow: true },
  };
}

// The results view is rendered by <Shell> in app/(main)/layout.tsx.
export default function SearchPage() {
  return null;
}
