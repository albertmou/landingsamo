import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: menú digital con pedido por WhatsApp";
const description =
  "Menú en el celular con carrito que arma el pedido y lo envía por WhatsApp. Demo de Deep con el menú real de Soda 506.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/menu", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
