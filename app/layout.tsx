import { SITE_URL } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import { Footer } from "@/components/Footer";
import { MusicPlayer } from "@/components/MusicPlayer";
import { Providers } from "@/components/Providers";
import "./globals.css";

// Display face for the wordmark and big headings.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "goshopp — search everything you can buy",
    template: "%s · goshopp",
  },
  description:
    "Everything you desire, at a glance: one search across India's favourite stores, from luxury to budget.",
  openGraph: {
    title: "goshopp — search everything you can buy",
    description: "Everything you desire, at a glance.",
    siteName: "goshopp",
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  // Admitad (Mitgo) site ownership check.
  verification: { other: { "mitgo-verification": "32de8b5b-4b44-4034-80fb-ed8392d639d8" } },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${sora.variable} h-full antialiased`}>
      <body className="relative isolate flex min-h-full flex-col">
        <a
          href="#main"
          className="bg-ink sr-only z-[70] rounded-full px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </a>
        <Providers>
          {children}
          <Footer />
          <MusicPlayer />
        </Providers>
      </body>
    </html>
  );
}
