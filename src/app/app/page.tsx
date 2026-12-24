import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck, Package, ShoppingBag, Users, Wallet } from "lucide-react";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { ROLES, TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { revocarInvitacion } from "./acciones";
import CrearNegocio from "./CrearNegocio";
import Invitar from "./Invitar";
import QuitarMiembro from "./QuitarMiembro";

const fecha = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const accesos = [
  { icon: CalendarCheck, nombre: "Agenda", texto: "Citas de hoy y recordatorios", href: "/app/agenda" },
  { icon: ShoppingBag, nombre: "Pedidos", texto: "Lo que piden por el link o el QR", href: "/app/pedidos" },
  { icon: Users, nombre: "Clientes", texto: "Quién vuelve y quién se aleja", href: "/app/clientes" },
  { icon: Wallet, nombre: "Caja", texto: "Ventas y gastos del mes", href: "/app/caja" },
  { icon: Package, nombre: "Inventario", texto: "Facturas y existencias", href: "/app/inventario" },
];

export default async function AppPage() {
  if (!supabaseConfigurado) {
    return (
      <MarcoApp>
        <Pendiente />
      </MarcoApp>
    );
  }
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app");
  if (!actual) {
    return (
      <MarcoApp negocios={[]}>
        <CrearNegocio />
      </MarcoApp>
    );
  }

  const esDueno = actual.rol === "dueno";
  const [{ data: equipo }, { data: pendientes }] = await Promise.all([
    supabase.from("miembros").select("usuario_id, rol, nombre, correo").eq("negocio_id", actual.id).order("creado_en"),
    esDueno
      ? supabase
          .from("invitaciones")
          .select("id, nombre, rol, vence_en")
          .eq("negocio_id", actual.id)
          .is("aceptada_en", null)
          .eq("revocada", false)
          .gt("vence_en", new Date().toISOString())
          .order("creada_en", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; nombre: string | null; rol: "dueno" | "empleado"; vence_en: string }[] }),
  ]);

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>{actual.nombre}</h1>
        <p>
          {TIPOS_NEGOCIO[actual.tipo]} · {ROLES[actual.rol]}
          {actual.estado === "piloto" && actual.piloto_hasta ? ` · Piloto gratis hasta el ${fecha(actual.piloto_hasta)}` : ""}
        </p>
      </header>

      <section className="tarjeta" aria-labelledby="equipo-titulo">
        <h2 id="equipo-titulo">Equipo</h2>
        <ul className="app-lista">
          {(equipo ?? []).map((m) => {
            const nombre = m.nombre || m.correo || "Sin nombre";
            const soyYo = m.usuario_id === user.id;
            return (
              <li key={m.usuario_id}>
                <span>
                  <strong>{nombre}</strong>
                  {soyYo && " (vos)"}
                  <span className="app-dato">
                    {ROLES[m.rol]}
                    {m.nombre && m.correo ? ` · ${m.correo}` : ""}
                  </span>
                </span>
                {esDueno && !soyYo && <QuitarMiembro usuario={m.usuario_id} nombre={nombre} />}
              </li>
            );
          })}
        </ul>

        {esDueno && (
          <>
            <h3>Invitar a alguien</h3>
            <Invitar />
            {(pendientes ?? []).length > 0 && (
              <>
                <h3>Invitaciones sin usar</h3>
                <ul className="app-lista">
                  {(pendientes ?? []).map((i) => (
                    <li key={i.id}>
                      <span>
                        <strong>{i.nombre}</strong>
                        <span className="app-dato">
                          {ROLES[i.rol]} · vence el {fecha(i.vence_en.slice(0, 10))}
                        </span>
                      </span>
                      <form action={revocarInvitacion}>
                        <input type="hidden" name="id" value={i.id} />
                        <button type="submit" className="btn btn-sm" aria-label={`Anular la invitación de ${i.nombre}`}>
                          Anular
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="accesos-titulo">
        <h2 id="accesos-titulo">Ir a</h2>
        <ul className="app-proximos">
          {accesos.map(({ icon: Icon, nombre, texto, href }) => (
            <li key={nombre}>
              <Icon aria-hidden="true" />
              <Link href={href}><strong>{nombre}</strong></Link>
              <span className="app-dato">{texto}</span>
            </li>
          ))}
        </ul>
      </section>
    </MarcoApp>
  );
}
