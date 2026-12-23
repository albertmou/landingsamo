import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { caseStudy } from "@/app/data/landing";

const demos = [
  { href: "/demos/menu", title: `Hacer un pedido en ${caseStudy.name}` },
  { href: "/demos/inventario", title: "Subir una factura con una foto" },
  { href: "/demos/caja", title: "Ver la caja del mes" },
];

export default function Demos() {
  return (
    <section id="demos" className="real">
      <div className="ancho">
        <div>
          <h2>Todo empezó en una soda de Escazú</h2>
          <p>{caseStudy.text}</p>
          <p>Probá estas tres demos. No hay que registrarse:</p>
          <div className="demos">
            {demos.map((d) => (
              <Link key={d.href} href={d.href}>
                {d.title} <ArrowRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
        <div className="fotos">
          {caseStudy.images.map((img) => (
            <Image key={img.src} src={img.src} alt={img.alt} width={img.width} height={img.height} sizes="(min-width: 860px) 20vw, 33vw" />
          ))}
        </div>
      </div>
    </section>
  );
}
