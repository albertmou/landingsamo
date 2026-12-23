import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: inventario desde tus facturas";
const description =
  "Toma una foto de la factura del proveedor: Deep la transcribe, la revisas y se suma al inventario y a la caja. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/inventario", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
