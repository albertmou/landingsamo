import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Settings } from "lucide-react";
import MarcoApp, { NoIncluido, Pendiente } from "@/app/components/app/MarcoApp";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { ahoraCR, diaCorto, duracion, ESTADOS_CITA, etiquetaDia, horarioDesdeFilas, mensajeRecordatorio, type EstadoCitaDB } from "@/lib/negocio/agenda";
import { colones, hora12, sumarDias } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import AccionesCita from "./AccionesCita";
import FormCita from "./FormCita";
import Recordar from "./Recordar";

export const metadata: Metadata = { title: "Agenda", robots: { index: false } };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/agenda");
  if (!actual) redirect("/app");
  if (!incluye(actual, "agenda")) return <MarcoApp negocios={negocios} actual={actual}><NoIncluido modulo="la agenda" /></MarcoApp>;

  const ahora = ahoraCR();
  const hoy = ahora.fecha;
  const pedido = (await searchParams).dia ?? "";
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(pedido) && !Number.isNaN(Date.parse(pedido)) ? pedido : hoy;
  const manana = sumarDias(hoy, 1);

  const [{ data: servicios }, { data: filasHorario }, { data: delDia }, { data: proximas }] = await Promise.all([
    supabase.from("servicios").select("id, nombre, minutos, precio").eq("negocio_id", actual.id).eq("activo", true).order("nombre"),
    supabase.from("horarios").select("dia, abre, cierra").eq("negocio_id", actual.id),
    supabase.from("citas").select("id, nombre, telefono, fecha, hora, minutos, precio, estado, recordada, notas, servicio_id").eq("negocio_id", actual.id).eq("fecha", dia).order("hora"),
    supabase.from("citas").select("id, nombre, telefono, fecha, hora, minutos, estado, recordada, servicio_id").eq("negocio_id", actual.id)
      .in("estado", ["pendiente", "confirmada"]).gte("fecha", hoy).lte("fecha", sumarDias(hoy, 60)).order("fecha").order("hora"),
  ]);
  const horario = horarioDesdeFilas(filasHorario ?? []);
  const nombreServicio = new Map((servicios ?? []).map((s) => [s.id, s.nombre]));
  const ocupado = (proximas ?? []).map((c) => ({ id: c.id, fecha: c.fecha, hora: c.hora.slice(0, 5), minutos: c.minutos }));
  const porRecordar = (proximas ?? []).filter((c) => c.fecha === manana && !c.recordada);
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i));
  const cuenta = (f: string) => (proximas ?? []).filter((c) => c.fecha === f).length;
  const recordatorio = (c: { nombre: string; fecha: string; hora: string; servicio_id: string | null }) =>
    mensajeRecordatorio({ ...c, servicio: nombreServicio.get(c.servicio_id ?? "") ?? "tu servicio" }, actual.nombre, hoy);
  const listas = (servicios ?? []).length > 0 && (filasHorario ?? []).length > 0;
  const esDueno = actual.rol === "dueno";

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo app-fila">
        <div>
          <h1>Agenda</h1>
          <p>Las citas que reservan tus clientes por el link y las que anotás vos.</p>
        </div>
        <Link href="/app/agenda/ajustes" className="btn btn-sm"><Settings aria-hidden="true" /> Servicios y horario</Link>
      </header>

      {!listas && (
        <p className="app-alerta">
          {esDueno
            ? <>Para recibir reservas, primero agregá tus servicios y tu horario en <Link href="/app/agenda/ajustes">Servicios y horario</Link>.</>
            : "La persona dueña todavía no configuró los servicios y el horario."}
        </p>
      )}

      {porRecordar.length > 0 && (
        <section className="tarjeta" aria-labelledby="recordar-titulo">
          <h2 id="recordar-titulo">Recordar las citas de mañana</h2>
          <p className="app-dato">Un mensaje el día antes baja mucho las citas perdidas.</p>
          <ul className="app-lista">
            {porRecordar.map((c) => (
              <li key={c.id}>
                <span><strong>{c.nombre}</strong><span className="app-dato">{hora12(c.hora.slice(0, 5))} · {nombreServicio.get(c.servicio_id ?? "") ?? "Servicio"}</span></span>
                <Recordar id={c.id} nombre={c.nombre} telefono={c.telefono} mensaje={recordatorio(c)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="Días" className="app-semana">
        {semana.map((f) => (
          <Link key={f} href={`/app/agenda?dia=${f}`} aria-current={f === dia ? "date" : undefined}>
            <span>{f === hoy ? "Hoy" : diaCorto(f)}</span>
            <strong>{Number(f.slice(8))}</strong>
            <small>{cuenta(f) ? `${cuenta(f)} cita${cuenta(f) === 1 ? "" : "s"}` : "—"}</small>
          </Link>
        ))}
      </nav>

      <section className="tarjeta" aria-labelledby="dia-titulo">
        <div className="app-meses">
          <Link href={`/app/agenda?dia=${sumarDias(dia, -1)}`} className="redondo" aria-label="Día anterior"><ArrowLeft aria-hidden="true" /></Link>
          <h2 id="dia-titulo">{etiquetaDia(dia, hoy)}</h2>
          <Link href={`/app/agenda?dia=${sumarDias(dia, 1)}`} className="redondo" aria-label="Día siguiente"><ArrowRight aria-hidden="true" /></Link>
        </div>
        {!delDia?.length ? (
          <p>No hay citas este día.</p>
        ) : (
          <ul className="app-citas">
            {delDia.map((c) => {
              const estado = c.estado as EstadoCitaDB;
              return (
                <li key={c.id} data-estado={estado}>
                  <div className="app-cita-hora">
                    <strong>{hora12(c.hora.slice(0, 5))}</strong>
                    <span>{duracion(c.minutos)}</span>
                  </div>
                  <div className="app-cita-cuerpo">
                    <div className="app-fila">
                      <strong>{c.nombre}</strong>
                      <span className="app-etiqueta" data-estado={estado}>{ESTADOS_CITA[estado]}</span>
                    </div>
                    <p className="app-dato">
                      {nombreServicio.get(c.servicio_id ?? "") ?? "Servicio"} · {colones(Number(c.precio))} · {c.telefono.slice(0, 4)}-{c.telefono.slice(4)}
                      {c.recordada ? " · recordada" : ""}
                    </p>
                    {c.notas && <p className="app-notas">{c.notas}</p>}
                    <AccionesCita cita={{ ...c, hora: c.hora.slice(0, 5), estado }} horario={horario} ocupado={ocupado} ahora={ahora} recordatorio={recordatorio(c)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {(servicios ?? []).length > 0 && (
        <section className="tarjeta" aria-labelledby="anotar-titulo">
          <h2 id="anotar-titulo">Anotar una cita</h2>
          <p className="app-dato">Para las que llegan por teléfono o en persona.</p>
          <FormCita servicios={(servicios ?? []).map((s) => ({ ...s, precio: Number(s.precio) }))} horario={horario} ocupado={ocupado} ahora={ahora} fecha={dia} />
        </section>
      )}
    </MarcoApp>
  );
}
