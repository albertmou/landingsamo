import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: clientes y fidelización";
const description =
  "Historial de cada cliente, tarjeta de lealtad y cupones para que vuelva. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/clientes", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
