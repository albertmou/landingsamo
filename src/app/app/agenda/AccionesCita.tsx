"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { MessageCircle } from "lucide-react";
import type { Horario } from "@/lib/motores/citas";
import { hora12, type Momento } from "@/lib/motores/fechas";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { libres, type EstadoCitaDB, type Ocupado } from "@/lib/negocio/agenda";
import Confirmar from "@/app/components/app/Confirmar";
import { cambiarEstadoCita, marcarRecordada, reprogramarCita, type Estado } from "../agenda-acciones";

type Props = {
  cita: { id: string; nombre: string; telefono: string; fecha: string; hora: string; minutos: number; estado: EstadoCitaDB };
  horario: Horario;
  ocupado: Ocupado[];
  ahora: Momento;
  recordatorio: string;
};

const Boton = ({ id, estado, children, primario }: { id: string; estado: string; children: React.ReactNode; primario?: boolean }) => (
  <form action={cambiarEstadoCita}>
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="estado" value={estado} />
    <button type="submit" className={`btn btn-sm${primario ? " btn-primary" : ""}`}>{children}</button>
  </form>
);

export default function AccionesCita({ cita, horario, ocupado, ahora, recordatorio }: Props) {
  const [moviendo, setMoviendo] = useState(false);
  const [fecha, setFecha] = useState(cita.fecha < ahora.fecha ? ahora.fecha : cita.fecha);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(async (p, f) => {
    const r = await reprogramarCita(p, f);
    if (r.ok) setMoviendo(false);
    return r;
  }, {});
  if (cita.estado !== "pendiente" && cita.estado !== "confirmada") return null;
  const horas = libres(ocupado.filter((o) => o.id !== cita.id), horario, cita.minutos, fecha, ahora);
  const yaPaso = `${cita.fecha} ${cita.hora}` <= `${ahora.fecha} ${ahora.hora}`;
  const llego = cita.fecha <= ahora.fecha; // "Vino" y "No vino" solo desde el día de la cita

  return (
    <>
      <div className="botones">
        {cita.estado === "pendiente" && !yaPaso && <Boton id={cita.id} estado="confirmada">Confirmó</Boton>}
        {llego && <Boton id={cita.id} estado="cumplida" primario={yaPaso}>Vino</Boton>}
        {yaPaso && <Boton id={cita.id} estado="ausente">No vino</Boton>}
        <a className="btn btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(recordatorio, cita.telefono)}
          onClick={() => void marcarRecordada(cita.id)}>
          <MessageCircle aria-hidden="true" /> Escribirle
        </a>
        <button type="button" className="btn btn-sm" aria-expanded={moviendo} onClick={() => setMoviendo(!moviendo)}>Cambiar hora</button>
        <Confirmar accion={cambiarEstadoCita} campos={{ id: cita.id, estado: "cancelada" }} pregunta={`¿Cancelar la cita de ${cita.nombre}?`} etiqueta={`Cancelar la cita de ${cita.nombre}`}>
          Cancelar
        </Confirmar>
      </div>
      {moviendo && (
        <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario app-mover">
          <input type="hidden" name="id" value={cita.id} />
          <div className="par">
            <div>
              <label htmlFor={`m-fecha-${cita.id}`}>Nueva fecha</label>
              <input id={`m-fecha-${cita.id}`} name="fecha" type="date" min={ahora.fecha} value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div>
              <label htmlFor={`m-hora-${cita.id}`}>Nueva hora</label>
              {horas.length ? (
                <select id={`m-hora-${cita.id}`} name="hora">{horas.map((h) => <option key={h} value={h}>{hora12(h)}</option>)}</select>
              ) : <p className="app-dato" id={`m-hora-${cita.id}`}>Sin espacios ese día.</p>}
            </div>
          </div>
          {estado.error && <p className="falta" role="alert">{estado.error}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={enviando || !horas.length}>Mover la cita</button>
        </form>
      )}
    </>
  );
}
