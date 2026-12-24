"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, MessageCircle } from "lucide-react";
import { reservarPublico } from "@/app/app/agenda-acciones";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { colones, hora12, type Momento } from "@/lib/motores/fechas";
import { diaCorto, diasConEspacio, duracion, etiquetaDia, horarioDesdeFilas, libres, mensajeReserva, type FilaHorario, type Ocupado } from "@/lib/negocio/agenda";

type Servicio = { id: string; nombre: string; minutos: number; precio: number };
type Props = { slug: string; negocio: string; telefono: string | null; servicios: Servicio[]; horario: FilaHorario[]; ocupado: Ocupado[]; ahora: Momento };

export default function Reservar({ slug, negocio, telefono, servicios, horario: filas, ocupado: inicial, ahora }: Props) {
  const horario = useMemo(() => horarioDesdeFilas(filas), [filas]);
  const [ocupado, setOcupado] = useState(inicial);
  const [servicio, setServicio] = useState<Servicio | null>(servicios.length === 1 ? servicios[0] : null);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hecha, setHecha] = useState<{ nombre: string } | null>(null);
  // Una vez que la persona llenó sus datos, no se pierden aunque tenga que elegir otra hora.
  const [conDatos, setConDatos] = useState(false);

  const dias = servicio ? diasConEspacio(ocupado, horario, servicio.minutos, ahora, 21) : [];
  const horas = servicio && fecha ? libres(ocupado, horario, servicio.minutos, fecha, ahora) : [];

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!servicio || !fecha || !hora) return setError("Elegí el servicio, el día y la hora.");
    const f = new FormData(e.currentTarget);
    const nombre = String(f.get("nombre") ?? "").trim();
    const tel = String(f.get("telefono") ?? "").replace(/\D/g, "").replace(/^506(?=\d{8}$)/, "");
    if (!nombre) return setError("Escribí tu nombre.");
    if (tel.length !== 8) return setError("Escribí un teléfono de 8 dígitos para confirmarte la cita.");
    setEnviando(true);
    setError("");
    const r = await reservarPublico({ slug, servicio: servicio.id, fecha, hora, nombre, telefono: tel, acepta: f.get("acepta") === "si", notas: String(f.get("notas") ?? "") });
    setEnviando(false);
    if (!r.ok) {
      setError(r.error);
      // Si alguien más tomó ese espacio, se marca como ocupado para que no se vuelva a ofrecer.
      if (r.error.includes("no está libre")) { setOcupado([...ocupado, { fecha, hora, minutos: servicio.minutos }]); setHora(""); }
      return;
    }
    setHecha({ nombre });
  };

  if (hecha && servicio) {
    return (
      <section className="tarjeta" aria-live="polite">
        <h2 className="publico-listo"><CalendarCheck2 aria-hidden="true" /> ¡Cita reservada!</h2>
        <p className="lead">{servicio.nombre}: {etiquetaDia(fecha, ahora.fecha)}, {hora12(hora)}</p>
        <p>{negocio} te va a escribir para confirmarla. Si no podés llegar, avisales con tiempo.</p>
        {telefono && (
          <p><a className="btn btn-primary" target="_blank" rel="noopener noreferrer"
            href={enlaceWhatsapp(mensajeReserva({ negocio, servicio: servicio.nombre, fecha, hora, nombre: hecha.nombre, precio: servicio.precio }), telefono)}>
            <MessageCircle aria-hidden="true" /> Escribirle al negocio
          </a></p>
        )}
      </section>
    );
  }

  return (
    <form onSubmit={enviar} className="publico-pedir" noValidate>
      <section className="tarjeta" aria-labelledby="paso-1">
        <h2 id="paso-1">1. ¿Qué servicio?</h2>
        <div className="app-opciones" role="radiogroup" aria-labelledby="paso-1">
          {servicios.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={servicio?.id === s.id} className="app-opcion"
              onClick={() => { setServicio(s); setFecha(""); setHora(""); setError(""); }}>
              <strong>{s.nombre}</strong>
              <span>{duracion(s.minutos)} · {colones(s.precio)}</span>
            </button>
          ))}
        </div>
      </section>

      {servicio && (
        <section className="tarjeta" aria-labelledby="paso-2">
          <h2 id="paso-2">2. ¿Qué día?</h2>
          {dias.length ? (
            <div className="app-dias" role="radiogroup" aria-labelledby="paso-2">
              {dias.map((d) => (
                <button key={d} type="button" role="radio" aria-checked={fecha === d} className="app-opcion app-opcion-dia"
                  aria-label={etiquetaDia(d, ahora.fecha)} onClick={() => { setFecha(d); setHora(""); setError(""); }}>
                  <span>{d === ahora.fecha ? "Hoy" : diaCorto(d)}</span>
                  <strong>{Number(d.slice(8))}</strong>
                </button>
              ))}
            </div>
          ) : <p className="app-nota">No quedan espacios en las próximas 3 semanas. Escribile al negocio.</p>}
        </section>
      )}

      {servicio && fecha && (
        <section className="tarjeta" aria-labelledby="paso-3">
          <h2 id="paso-3">3. ¿A qué hora? <span className="app-dato">{etiquetaDia(fecha, ahora.fecha)}</span></h2>
          <div className="app-horas" role="radiogroup" aria-labelledby="paso-3">
            {horas.map((h) => (
              <button key={h} type="button" role="radio" aria-checked={hora === h} className="app-opcion app-opcion-hora" onClick={() => { setHora(h); setConDatos(true); setError(""); }}>
                {hora12(h)}
              </button>
            ))}
          </div>
        </section>
      )}

      {conDatos && servicio && (
        <section className="tarjeta" aria-labelledby="paso-4">
          <h2 id="paso-4">4. Tus datos</h2>
          <div className="hoja app-formulario">
            <div className="par">
              <div>
                <label htmlFor="r-nombre">Tu nombre</label>
                <input id="r-nombre" name="nombre" autoComplete="name" required />
              </div>
              <div>
                <label htmlFor="r-telefono">WhatsApp</label>
                <input id="r-telefono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" placeholder="8888-8888" required />
              </div>
            </div>
            <div>
              <label htmlFor="r-notas">Notas (opcional)</label>
              <input id="r-notas" name="notas" maxLength={300} placeholder="Algo que el negocio deba saber" />
            </div>
            <label className="app-check">
              <input type="checkbox" name="acepta" value="si" />
              <span>Quiero recibir promociones de {negocio} por WhatsApp</span>
            </label>
          </div>
        </section>
      )}

      {servicio && (
        <div className="publico-barra">
          <span>{hora ? `${servicio.nombre} · ${etiquetaDia(fecha, ahora.fecha)}, ${hora12(hora)}` : "Elegí día y hora"}</span>
          {error && <p className="falta" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={enviando || !hora}>{enviando ? "Reservando…" : "Reservar cita"}</button>
        </div>
      )}
    </form>
  );
}
