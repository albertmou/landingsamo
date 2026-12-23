import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: panel del día";
const description =
  "Ventas, pedidos, pendientes y avisos de tu negocio en una sola pantalla. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/panel", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
