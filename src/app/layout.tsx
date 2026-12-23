import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Gabarito } from "next/font/google";
import "./globals.css";
import "./landing.css";
import Footer from "@/app/components/Footer";
import { baseOpenGraph, siteDescription, siteName, siteUrl } from "./site";

// Gabarito (títulos) es redonda como las letras del logo. Atkinson Hyperlegible
// (texto) está hecha para que cualquier persona distinga cada letra y número.
const display = Gabarito({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const body = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-body",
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

// Corre antes de pintar para que nadie vea un destello blanco de noche. Usa lo
// que la persona eligió; si no ha elegido, sigue al sistema.
const temaInicial = `(() => {
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const poner = () => {
    let guardado;
    try { guardado = localStorage.getItem("deep-tema"); } catch {}
    document.documentElement.dataset.tema = guardado || (sistema.matches ? "oscuro" : "claro");
  };
  poner();
  sistema.addEventListener("change", poner);
})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CR" data-scroll-behavior="smooth" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body className="font-body">
        {children}
        <Footer />
      </body>
    </html>
  );
}
