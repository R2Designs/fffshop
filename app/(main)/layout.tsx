import { Shell } from "@/components/Shell";

/**
 * "/" and "/search" share this layout. The <Shell> renders both views and
 * stays mounted across navigation, which is what lets the search bar animate
 * between them. The page files only provide metadata.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col">
      <Shell />
      {children}
    </div>
  );
}
