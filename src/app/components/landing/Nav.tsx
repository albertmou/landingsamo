import Link from "next/link";
import BotonTema from "../marca/BotonTema";
import Logo from "../marca/Logo";

const links = [
  { href: "#soluciones", label: "Qué hace" },
  { href: "#tu-rueda", label: "Tu rueda" },
  { href: "#precios", label: "Precios" },
  { href: "#preguntas", label: "Preguntas" },
];

export default function Nav() {
  return (
    <header className="nav">
      <nav aria-label="Principal" className="ancho vidrio">
        <Link href="/" className="marca" aria-label="Deep, inicio">
          <Logo />
        </Link>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
        <BotonTema />
        <a href="#contacto" className="btn btn-primary">
          Probar gratis
        </a>
      </nav>
    </header>
  );
}
