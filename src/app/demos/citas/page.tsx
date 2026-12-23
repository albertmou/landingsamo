"use client";

import { useState } from "react";
import { CalendarCheck, MessageCircle } from "lucide-react";
import { cambiarEstado, delDia, espaciosLibres, porRecordar, reprogramar, reservar, type Cita, type EstadoCita } from "@/lib/motores/citas";
import { normalizarTelefono } from "@/lib/motores/clientes";
import { colones, diaSemana, fechaLarga, hora12, sumarDias } from "@/lib/motores/fechas";
import { atenderCita, hacerTarea, tareasDelDia } from "@/lib/motores/negocio";
import Marco, { Aviso, campo, Campo, Cargando } from "../_partes/Marco";
import { useNegocio } from "../_partes/useNegocio";
import { abrirWhatsapp } from "../_partes/whatsapp";

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const nombreEstado: Record<EstadoCita, string> = {
  pendiente: "Sin confirmar",
  confirmada: "Confirmada",
  cumplida: "Atendida",
  ausente: "No llegó",
  cancelada: "Cancelada",
};

export default function CitasDemoPage() {
  const { estado, cambiar, borrar } = useNegocio("salon");
  const [servicioId, setServicio] = useState("corte");
  const [fecha, setFecha] = useState<string | null>(null);
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [moviendo, setMoviendo] = useState<Cita | null>(null);
  const [verDia, setVerDia] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ error?: string | null; bien?: string }>({});
  const [avisoAgenda, setAvisoAgenda] = useState<string | null>(null);

  const marco = {
    demo: "citas",
    titulo: "Citas sin llamadas ni libreta",
    texto: "Reservá como si fueras cliente y mirá cómo cae la cita en la agenda del salón. Los espacios ocupados no se ofrecen dos veces.",
    borrar,
  };
  if (!estado) return <Marco {...marco}><Cargando /></Marco>;

  const { n, ahora } = estado;
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(ahora.fecha, i));
  const servicio = n.servicios.find((s) => s.id === (moviendo?.servicioId ?? servicioId))!;
  const dia = fecha ?? dias[1];
  const libres = espaciosLibres(n.citas, n.horario, moviendo?.minutos ?? servicio.minutos, dia, ahora, moviendo?.id);
  const agenda = verDia ?? dias[0];
  const recordatorios = porRecordar(n.citas, ahora.fecha);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hora) return setAviso({ error: "Elegí una hora." });
    if (moviendo) {
      const error = cambiar((x, a) => ({ ...x, citas: reprogramar(x.citas, x.horario, moviendo.id, dia, hora, a) }));
      setAviso(error ? { error } : { bien: `La cita de ${moviendo.nombre} quedó para el ${fechaLarga(dia)} a las ${hora12(hora)}` });
      if (error) return;
      setMoviendo(null);
    } else {
      const tel = normalizarTelefono(telefono);
      if (!tel) return setAviso({ error: "El teléfono debe tener 8 dígitos." });
      const error = cambiar((x, a) => ({
        ...x,
        citas: reservar(x.citas, x.horario, servicio, { id: crypto.randomUUID(), nombre, telefono: tel, fecha: dia, hora, acepta: acepta || undefined }, a),
      }));
      setAviso(error ? { error } : { bien: `Listo, ${nombre.trim()}: ${servicio.nombre.toLowerCase()} el ${fechaLarga(dia)} a las ${hora12(hora)}` });
      if (error) return;
      setNombre("");
      setTelefono("");
      setAcepta(false);
    }
    setHora("");
    setVerDia(dia);
  };

  const pasar = (c: Cita, a: EstadoCita) =>
    setAvisoAgenda(
      cambiar((x, t) => (a === "cumplida" ? atenderCita(x, c.id, t) : { ...x, citas: cambiarEstado(x.citas, c.id, a) })),
    );

  const recordar = (c: Cita) => {
    const tarea = tareasDelDia(n, ahora.fecha).find((t) => t.tipo === "cita" && t.ref === c.id);
    if (!tarea?.mensaje) return;
    abrirWhatsapp(tarea.mensaje, c.telefono);
    cambiar((x, a) => hacerTarea(x, tarea, a.fecha));
  };

  const botonesDia = (elegido: string, elegir: (d: string) => void, etiqueta: string) => (
    <div className="flex flex-wrap gap-2" role="group" aria-label={etiqueta}>
      {dias.map((d, i) => (
        <button key={d} type="button" className="chip !px-4" aria-pressed={d === elegido} aria-label={fechaLarga(d)} onClick={() => elegir(d)}>
          {i === 0 ? "Hoy" : `${DIAS[diaSemana(d)]} ${Number(d.slice(8))}`}
        </button>
      ))}
    </div>
  );

  return (
    <Marco {...marco}>
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={enviar} className="card p-5 sm:p-6 space-y-5" id="reservar">
          <div>
            <p className="eyebrow">Lo que ve tu cliente</p>
            <h2 className="font-display text-[28px] leading-tight mt-1">
              {moviendo ? `Mover la cita de ${moviendo.nombre}` : `Reservar en ${n.nombre}`}
            </h2>
          </div>
          {!moviendo && (
            <Campo nombre="Servicio">
              <select className={campo} value={servicioId} onChange={(e) => { setServicio(e.target.value); setHora(""); }}>
                {n.servicios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} · {s.minutos} min · {colones(s.precio)}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <div className="space-y-2">
            <p className="text-[14px] text-[var(--texto-2)]">Día</p>
            {botonesDia(dia, (d) => { setFecha(d); setHora(""); }, "Día de la cita")}
          </div>
          <div className="space-y-2">
            <p className="text-[14px] text-[var(--texto-2)]">Hora</p>
            {libres.length ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Hora de la cita">
                {libres.map((h) => (
                  <button key={h} type="button" className="chip !px-4 tabular-nums" aria-pressed={h === hora} onClick={() => setHora(h)}>
                    {hora12(h)}
                  </button>
                ))}
              </div>
            ) : (
              <p>No quedan espacios ese día. Probá con otro.</p>
            )}
          </div>
          {!moviendo && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Campo nombre="Nombre">
                  <input className={campo} autoComplete="name" required maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
                </Campo>
                <Campo nombre="Teléfono">
                  <input className={campo} type="tel" inputMode="tel" autoComplete="tel" required value={telefono} onChange={(e) => setTelefono(e.target.value)} />
                </Campo>
              </div>
              <label className="flex items-center gap-3 min-h-[44px]">
                <input type="checkbox" className="h-5 w-5 accent-[var(--carreta)]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                Quiero recibir promociones del salón
              </label>
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary">{moviendo ? "Guardar la nueva hora" : "Reservar"}</button>
            {moviendo && (
              <button type="button" className="btn" onClick={() => { setMoviendo(null); setHora(""); }}>
                Dejarla como estaba
              </button>
            )}
          </div>
          <Aviso {...aviso} />
        </form>

        <section className="card p-5 sm:p-6 space-y-5" aria-labelledby="agenda">
          <div>
            <p className="eyebrow">Lo que ves vos</p>
            <h2 id="agenda" className="font-display text-[28px] leading-tight mt-1">Agenda</h2>
          </div>
          {botonesDia(agenda, setVerDia, "Día de la agenda")}
          {delDia(n.citas, agenda).length === 0 ? (
            <p className="text-[var(--texto-2)]">No hay citas este día.</p>
          ) : (
            <ul className="divide-y divide-[var(--linea)]">
              {delDia(n.citas, agenda).map((c) => {
                const abierta = c.estado === "pendiente" || c.estado === "confirmada";
                return (
                  <li key={c.id} className="py-4 first:pt-0">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="font-semibold">
                          <span className="tabular-nums">{hora12(c.hora)}</span> · {c.nombre}
                        </p>
                        <p className="text-[15px] text-[var(--texto-2)]">
                          {n.servicios.find((s) => s.id === c.servicioId)?.nombre} · {colones(c.precio)}
                        </p>
                      </div>
                      <p className={`text-[15px] font-semibold ${c.estado === "confirmada" || c.estado === "cumplida" ? "text-[var(--bien)]" : "text-[var(--texto-2)]"}`}>
                        {nombreEstado[c.estado]}
                      </p>
                    </div>
                    {abierta && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {c.fecha === ahora.fecha && <button type="button" className="chip" onClick={() => pasar(c, "cumplida")}>Ya la atendí</button>}
                        {c.fecha === ahora.fecha && <button type="button" className="chip" onClick={() => pasar(c, "ausente")}>No llegó</button>}
                        {c.estado === "pendiente" && c.fecha > ahora.fecha && <button type="button" className="chip" onClick={() => pasar(c, "confirmada")}>Confirmó</button>}
                        <button
                          type="button"
                          className="chip"
                          onClick={() => {
                            setMoviendo(c);
                            setFecha(null);
                            setHora("");
                            setAviso({});
                            document.getElementById("reservar")?.scrollIntoView({ block: "start" });
                          }}
                        >
                          Mover
                        </button>
                        <button type="button" className="chip" onClick={() => pasar(c, "cancelada")}>Cancelar</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Aviso error={avisoAgenda} />
        </section>
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="recordatorios">
        <h2 id="recordatorios" className="font-display text-[28px] leading-tight">Recordatorios para mañana</h2>
        {recordatorios.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-[var(--bien)] font-semibold">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" /> No queda nadie por avisar.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--linea)]">
            {recordatorios.map((c) => (
              <li key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <span>
                  <b>{c.nombre}</b>, {hora12(c.hora)}
                </span>
                <button type="button" className="btn btn-sm" onClick={() => recordar(c)}>
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar recordatorio
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Marco>
  );
}
