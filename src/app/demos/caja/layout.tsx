import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: control de ventas y gastos";
const description =
  "Anotá ventas y gastos, mirá la utilidad y el margen del mes y descargá todo en un archivo CSV. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/caja", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
