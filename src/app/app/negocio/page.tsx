import Link from "next/link";
import { redirect } from "next/navigation";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { ROLES, TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { revocarInvitacion } from "../acciones";
import NegocioForm from "./NegocioForm";
import AvisosForm from "./AvisosForm";
import AccesoSoporte from "./AccesoSoporte";
import { configWhatsapp } from "@/lib/whatsapp/whatsapp";
import Invitar from "../Invitar";
import QuitarMiembro from "../QuitarMiembro";

const fecha = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });


export default async function NegocioPage() {
  if (!supabaseConfigurado) {
    return (
      <MarcoApp>
        <Pendiente />
      </MarcoApp>
    );
  }
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/negocio");
  if (!actual) redirect("/app");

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

  const { data: acceso } = esDueno
    ? await supabase.from("accesos_soporte").select("hasta").eq("negocio_id", actual.id).maybeSingle()
    : { data: null };

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Negocio y equipo</h1>
        <p>
          {TIPOS_NEGOCIO[actual.tipo]} · {ROLES[actual.rol]}
          {actual.estado === "piloto" && actual.piloto_hasta ? ` · Piloto gratis hasta el ${fecha(actual.piloto_hasta)}` : ""}
        </p>
      </header>

      <section className="tarjeta" aria-labelledby="datos-titulo">
        <h2 id="datos-titulo">Datos del negocio</h2>
        {esDueno ? (
          <NegocioForm inicial={{ nombre: actual.nombre, tipo: actual.tipo, telefono: actual.telefono ?? "" }} />
        ) : (
          <p className="app-dato">Solo la persona dueña cambia estos datos.</p>
        )}
      </section>

      {esDueno && (
        <section className="tarjeta" aria-labelledby="avisos-titulo">
          <h2 id="avisos-titulo">Mensajes automáticos</h2>
          <p className="app-dato">
            {configWhatsapp()
              ? "Salen del WhatsApp de Deep a nombre de tu negocio. Mientras no los actives, todo se manda con un toque desde tu celular."
              : "El WhatsApp automático todavía no está conectado. Mientras tanto, los recordatorios y avisos se mandan con un toque desde tu celular."}
          </p>
          <AvisosForm avisos={(actual.avisos ?? {}) as { recordatorios?: boolean; pedidos?: boolean }} disponible={!!configWhatsapp()} />
        </section>
      )}

      {esDueno && (
        <section className="tarjeta" aria-labelledby="soporte-titulo">
          <h2 id="soporte-titulo">Soporte de Deep</h2>
          <AccesoSoporte hasta={acceso?.hasta ?? null} />
        </section>
      )}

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

    </MarcoApp>
  );
}
