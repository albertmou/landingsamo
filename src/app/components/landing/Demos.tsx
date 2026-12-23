import Image from "next/image";
import Link from "next/link";
import { caseStudy, demos } from "@/app/data/landing";
import Simbolo from "../marca/Simbolo";

export default function Demos() {
  return (
    <>
    <section id="demos" className="probar">
      <div className="ancho">
        <h2>Probá Deep sin registrarte</h2>
        <p className="lead">
          Siete demos con datos inventados. Cada una lleva un símbolo de Costa Rica que cuenta para qué sirve.
        </p>
        <ul>
          {demos.map((d) => (
            <li key={d.key}>
              <Link href={d.href}>
                <Simbolo nombre={d.simbolo} />
                <h3>{d.titulo}</h3>
                <p>{d.porque}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
    <section className="real">
      <div className="ancho">
        <div>
          <h2>Todo empezó en una soda de Escazú</h2>
          <p>{caseStudy.text}</p>
        </div>
        <div className="fotos">
          {caseStudy.images.map((img) => (
            <Image key={img.src} src={img.src} alt={img.alt} width={img.width} height={img.height} sizes="(min-width: 860px) 20vw, 33vw" />
          ))}
        </div>
      </div>
    </section>
    </>
  );
}
