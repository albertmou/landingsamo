import Link from "next/link";

const links = [
  { href: "#soluciones", label: "Soluciones" },
  { href: "#automatizaciones", label: "Automatizaciones" },
  { href: "#precios", label: "Precios" },
  { href: "#preguntas", label: "Preguntas" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[rgba(10,10,11,0.85)] backdrop-blur">
      <nav
        aria-label="Principal"
        className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-6"
      >
        <Link
          href="/"
          className="font-display font-semibold text-[26px] leading-none tracking-[-0.02em]"
        >
          Deep
        </Link>
        <ul className="hidden md:flex items-center gap-8 text-[13px] uppercase tracking-[0.12em]">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="text-[var(--paper-dim)] transition-colors hover:text-[var(--paper)]"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#contacto" className="btn btn-primary">
          Quiero ser piloto
        </a>
      </nav>
    </header>
  );
}
