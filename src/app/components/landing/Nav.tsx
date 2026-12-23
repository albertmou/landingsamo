import Link from "next/link";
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
        <a href="#contacto" className="btn btn-primary">
          Quiero probarlo
        </a>
      </nav>
    </header>
  );
}
