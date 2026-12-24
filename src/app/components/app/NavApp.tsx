"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const secciones = [
  { href: "/app", nombre: "Panel" },
  { href: "/app/agenda", nombre: "Agenda" },
  { href: "/app/pedidos", nombre: "Pedidos" },
  { href: "/app/catalogo", nombre: "Catálogo" },
  { href: "/app/clientes", nombre: "Clientes" },
  { href: "/app/marketing", nombre: "Marketing", soloDueno: true },
  { href: "/app/caja", nombre: "Caja" },
  { href: "/app/inventario", nombre: "Inventario" },
];

export default function NavApp({ dueno }: { dueno: boolean }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones" className="ancho app-nav">
      <ul>
        {secciones.filter((s) => dueno || !("soloDueno" in s)).map((s) => {
          const activa = s.href === "/app" ? ruta === "/app" : ruta.startsWith(s.href);
          return (
            <li key={s.href}>
              <Link href={s.href} aria-current={activa ? "page" : undefined}>
                {s.nombre}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
