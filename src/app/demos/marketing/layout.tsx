import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: campañas por WhatsApp";
const description =
  "Prepará un mensaje para cada cliente, con su nombre y su cupón, y mirá quién volvió. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/marketing", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
