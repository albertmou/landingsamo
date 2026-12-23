import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { caseStudy } from "@/app/data/landing";

const demos = [
  { href: "/demos/menu", title: `Pedir del menú de ${caseStudy.name}` },
  { href: "/demos/inventario", title: "Leer una factura con una foto" },
  { href: "/demos/caja", title: "Llevar la caja del mes" },
];

export default function Demos() {
  return (
    <section id="demos" className="real">
      <div className="ancho">
        <div>
          <h2>Empezó en una soda de Escazú</h2>
          <p>{caseStudy.text}</p>
          <p>Tres módulos ya se pueden probar, sin registrarte:</p>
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
