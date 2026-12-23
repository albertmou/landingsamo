import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { actualizado, esBorrador } from "@/app/data/legal";
import Logo from "../marca/Logo";

// Marco común de las páginas legales: cabecera simple, aviso de borrador y
// texto en una columna de lectura cómoda.
export default function PaginaLegal({ titulo, intro, children }: { titulo: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="landing legal">
      <header className="ancho legal-cabeza">
        <Link href="/" aria-label="Deep, inicio" className="marca">
          <Logo />
        </Link>
        <Link href="/" className="legal-volver">
          <ArrowLeft aria-hidden="true" /> Volver a Deep
        </Link>
      </header>
      <main className="ancho">
        <article className="legal-texto">
          <h1>{titulo}</h1>
          <p className="legal-fecha">Última actualización: {actualizado}</p>
          {esBorrador && (
            <p className="legal-aviso" role="note">
              Borrador en revisión legal. Puede cambiar antes de que Deep empiece a cobrar por el servicio.
            </p>
          )}
          <p className="lead">{intro}</p>
          {children}
        </article>
      </main>
    </div>
  );
}
