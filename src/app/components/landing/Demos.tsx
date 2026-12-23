import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { caseStudy } from "@/app/data/landing";
import Section from "./Section";

const demos = [
  {
    href: "/demos/menu",
    tag: "Pedidos y catálogo",
    title: "Menú digital con pedido por WhatsApp",
    text: "Arma un pedido con el menú real de Soda 506 y mira cómo llega listo al chat.",
  },
  {
    href: "/demos/inventario",
    tag: "Inventario y compras",
    title: "Inventario desde una foto de la factura",
    text: "Sube la factura del proveedor, revisa lo que se leyó y mira cómo se suma al inventario y a la caja.",
  },
  {
    href: "/demos/caja",
    tag: "Caja y finanzas",
    title: "Control de ventas y gastos",
    text: "Registra movimientos, mira tu utilidad del mes y exporta el reporte para tu contador.",
  },
];

export default function Demos() {
  return (
    <Section
      id="demos"
      eyebrow="Pruébalo ahora"
      title={
        <>
          No te lo contamos: <em>úsalo</em>
        </>
      }
      intro="Tres módulos ya funcionan como demo. Ábrelos desde tu celular, no necesitas registrarte."
    >
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {demos.map((d) => (
          <Link key={d.href} href={d.href} className="card group p-7 md:p-9 flex flex-col">
            <span className="eyebrow">{d.tag}</span>
            <span className="mt-4 font-display text-[28px] md:text-[32px] leading-tight">{d.title}</span>
            <span className="mt-3 text-[15px] text-[var(--paper-dim)]">{d.text}</span>
            <span className="mt-8 inline-flex items-center gap-1 text-[14px] text-[var(--accent-text)] group-hover:text-[var(--paper)]">
              Abrir demo <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>

      <article className="mt-16 grid lg:grid-cols-[1fr_1.4fr] gap-10 items-center">
        <div>
          <p className="eyebrow">Caso real · {caseStudy.place}</p>
          <h3 className="mt-3 font-display text-[32px] leading-tight">{caseStudy.name}</h3>
          <p className="mt-4 text-[16px] text-[var(--paper-dim)]">{caseStudy.text}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {caseStudy.images.map((img) => (
            <div
              key={img.src}
              className="relative aspect-[4/5] overflow-hidden rounded-[3px] border border-[var(--line)]"
            >
              <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 20vw, 33vw" className="object-cover" />
            </div>
          ))}
        </div>
      </article>
    </Section>
  );
}
