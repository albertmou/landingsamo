import type { Metadata } from "next";
import { baseOpenGraph } from "@/app/site";

const title = "Demo: citas y reservas";
const description =
  "Reservá una cita, mirala en la agenda y prepará el recordatorio por WhatsApp. Demo de Deep.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { ...baseOpenGraph, title, description, url: "/demos/citas", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
