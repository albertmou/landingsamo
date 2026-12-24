import Link from "next/link";
import { LogOut } from "lucide-react";
import { salir } from "@/app/app/acciones";
import type { MiNegocio } from "@/lib/cuentas/sesion";
import Logo from "../marca/Logo";
import ElegirNegocio from "./ElegirNegocio";
import NavApp from "./NavApp";

const AVISO: Partial<Record<string, string>> = {
  atrasada: "El pago de la membresía está pendiente. Todo sigue funcionando por unos días.",
  solo_lectura: "La membresía está en solo lectura: podés ver y exportar, pero no anotar nada nuevo.",
  cancelada: "La membresía está cancelada. Podés exportar tus datos por 30 días.",
};

export function NoIncluido({ modulo }: { modulo: string }) {
  return (
    <div className="tarjeta">
      <h1>Tu plan no incluye {modulo}</h1>
      <p className="lead">Lo tenés con el plan Negocio, junto con inventario, citas y marketing.</p>
      <p><Link href="/app/membresia" className="btn btn-primary">Ver los planes</Link></p>
    </div>
  );
}

// Marco de la app con sesión: logo, negocio abierto y botón para salir.
export default function MarcoApp({
  negocios,
  actual,
  children,
}: {
  negocios?: MiNegocio[];
  actual?: MiNegocio | null;
  children: React.ReactNode;
}) {
  return (
    <div className="landing app">
      <header className="ancho app-cabeza">
        <Link href="/app" aria-label="Deep, mi negocio" className="marca">
          <Logo />
        </Link>
        {actual && negocios && negocios.length > 1 ? (
          <ElegirNegocio negocios={negocios.map((n) => ({ id: n.id, nombre: n.nombre }))} actual={actual.id} />
        ) : actual ? (
          <span className="app-negocio">{actual.nombre}</span>
        ) : null}
        {negocios && (
          <form action={salir}>
            <button type="submit" className="btn btn-sm app-salir">
              <LogOut aria-hidden="true" /> Salir
            </button>
          </form>
        )}
      </header>
      {actual && <NavApp dueno={actual.rol === "dueno"} modulos={actual.modulos} />}
      <main className="ancho app-cuerpo">
        {actual && AVISO[actual.estado] && (
          <p className="app-membresia" data-estado={actual.estado}>
            {AVISO[actual.estado]} <Link href="/app/membresia">{actual.rol === "dueno" ? "Ir a Membresía" : "Ver detalles"}</Link>
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

export function Pendiente() {
  return (
    <div className="tarjeta">
      <h1>La app todavía no está conectada</h1>
      <p className="lead">
        Falta configurar la base de datos de Deep en este sitio. Mientras tanto, podés probar las demos desde la
        página principal.
      </p>
      <p>
        <Link href="/#demos" className="btn btn-primary">
          Ver las demos
        </Link>
      </p>
    </div>
  );
}
