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

const MODULO: Record<string, string> = { "/app/agenda": "agenda", "/app/pedidos": "pedidos", "/app/catalogo": "catalogo", "/app/clientes": "clientes", "/app/marketing": "marketing", "/app/caja": "caja", "/app/inventario": "inventario" };

export default function NavApp({ dueno, modulos }: { dueno: boolean; modulos: string[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones" className="ancho app-nav">
      <ul>
        {secciones.filter((s) => (dueno || !("soloDueno" in s)) && (!MODULO[s.href] || modulos.includes(MODULO[s.href]))).map((s) => {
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
