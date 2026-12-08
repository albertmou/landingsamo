import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import Footer from "@/app/components/Footer";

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
  title: "Tkyo",
  description: "Agencia digital en busca de ayudar a los emprendedores",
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
