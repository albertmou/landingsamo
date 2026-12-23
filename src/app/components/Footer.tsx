import Link from "next/link";

const links = [
  { href: "/#soluciones", label: "Soluciones" },
  { href: "/#automatizaciones", label: "Automatizaciones" },
  { href: "/#precios", label: "Precios" },
  { href: "/#preguntas", label: "Preguntas" },
  { href: "/demos/menu", label: "Demo de pedidos" },
  { href: "/demos/caja", label: "Demo de caja" },
  { href: "/demos/inventario", label: "Demo de inventario" },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)] py-12">
      <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row gap-8 md:items-start justify-between">
        <div>
          <Link href="/" className="font-display font-semibold text-[26px] leading-none tracking-[-0.02em]">
            Deep
          </Link>
          <p className="mt-3 max-w-xs text-[14px] text-[var(--paper-dim)]">
            Automatización para negocios locales.
          </p>
        </div>
        <nav aria-label="Pie de página">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-[14px]">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-[var(--paper-dim)] hover:text-[var(--paper)]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-6xl px-6 mt-10">
        <p className="border-t border-[var(--line)] pt-6 text-[13px] text-[var(--paper-dim)]">
          Deep · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}
