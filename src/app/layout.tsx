import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import Footer from "@/app/components/Footer";
import { baseOpenGraph, siteDescription, siteName, siteUrl } from "./site";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteName, template: `%s · ${siteName}` },
  description: siteDescription,
  openGraph: {
    ...baseOpenGraph,
    title: siteName,
    description: siteDescription,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${plexMono.variable}`}>
      {/* font-medium conserva el peso 500 que usaba la fuente anterior (Inter Medium) */}
      <body className="font-inter font-medium">
        {children}
        <Footer />
      </body>
    </html>
  );
}
