import Link from "next/link";
import { C } from "@/lib/marca/rueda";
import BotonTema from "./marca/BotonTema";
import Logo from "./marca/Logo";

const links = [
  { href: "/#soluciones", label: "Qué hace" },
  { href: "/demos/menu", label: "Demo de pedidos" },
  { href: "/#tu-rueda", label: "Tu rueda" },
  { href: "/demos/caja", label: "Demo de caja" },
  { href: "/#precios", label: "Precios" },
  { href: "/demos/inventario", label: "Demo de inventario" },
];

export default function Footer() {
  return (
    <footer className="pie">
      <div className="ancho">
        <div>
          <Link href="/" aria-label="Deep, inicio">
            <Logo acento={C.maiz} />
          </Link>
          <p>Hecho en Costa Rica · {new Date().getFullYear()}</p>
        </div>
        <nav aria-label="Pie de página">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <BotonTema conTexto />
      </div>
    </footer>
  );
}
