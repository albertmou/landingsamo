import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: control de ventas y gastos";
const description =
  "Registra ventas y gastos, mira la utilidad y el margen del mes y exporta a CSV. Demo de Tkyo.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/caja", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
