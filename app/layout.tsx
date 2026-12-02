import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { Blobs, Grain } from "@/components/Background";
import { Footer } from "@/components/Footer";
import { MusicPlayer } from "@/components/MusicPlayer";
import { Providers } from "@/components/Providers";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vista — search everything you can buy",
    template: "%s · Vista",
  },
  description:
    "Tout ce que vous désirez, en un regard. Everything you desire, at a glance: one search across India's favourite stores.",
  openGraph: {
    title: "Vista — search everything you can buy",
    description: "Everything you desire, at a glance.",
    siteName: "Vista",
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#FBF7F1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable} h-full antialiased`}>
      <body className="relative isolate flex min-h-full flex-col">
        <a
          href="#main"
          className="bg-ink text-creme sr-only z-[70] rounded-full px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </a>
        <Blobs />
        <Grain />
        <Providers>
          {children}
          <Footer />
          <MusicPlayer />
        </Providers>
      </body>
    </html>
  );
}
