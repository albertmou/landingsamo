"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import type { Horario } from "@/lib/motores/citas";
import type { Momento } from "@/lib/motores/fechas";
import { hora12 } from "@/lib/motores/fechas";
import { duracion, libres, type Ocupado } from "@/lib/negocio/agenda";
import { anotarCita, type Estado } from "../agenda-acciones";

type Servicio = { id: string; nombre: string; minutos: number; precio: number };

// Anotar una cita que llegó por teléfono o en persona.
export default function FormCita({ servicios, horario, ocupado, ahora, fecha: inicial }: {
  servicios: Servicio[]; horario: Horario; ocupado: Ocupado[]; ahora: Momento; fecha: string;
}) {
  const [servicio, setServicio] = useState(servicios[0]?.id ?? "");
  const [fecha, setFecha] = useState(inicial < ahora.fecha ? ahora.fecha : inicial);
  const [fuera, setFuera] = useState(false);
  const [clave, setClave] = useState(0);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(async (p, f) => {
    const r = await anotarCita(p, f);
    if (r.ok) setClave((k) => k + 1);
    return r;
  }, {});
  const s = servicios.find((x) => x.id === servicio);
  const horas = s ? libres(ocupado, horario, s.minutos, fecha, ahora) : [];
  const marca = (c: string) => ({ "aria-invalid": estado.errores?.[c] ? true : undefined, "aria-describedby": estado.errores?.[c] ? `c-${c}-falta` : undefined });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`c-${c}-falta`}>{estado.errores[c]}</p>;

  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate key={clave}>
      <div className="par">
        <div>
          <label htmlFor="c-servicio">Servicio</label>
          <select id="c-servicio" name="servicio" value={servicio} onChange={(e) => setServicio(e.target.value)} {...marca("servicio")}>
            {servicios.map((x) => <option key={x.id} value={x.id}>{x.nombre} · {duracion(x.minutos)}</option>)}
          </select>
          {falta("servicio")}
        </div>
        <div>
          <label htmlFor="c-fecha">Fecha</label>
          <input id="c-fecha" name="fecha" type="date" min={ahora.fecha} value={fecha} onChange={(e) => setFecha(e.target.value)} {...marca("fecha")} />
          {falta("fecha")}
        </div>
      </div>
      <div>
        <label htmlFor="c-hora">Hora</label>
        {fuera ? (
          <input id="c-hora" name="hora" type="time" step={300} required {...marca("hora")} />
        ) : horas.length ? (
          <select id="c-hora" name="hora" {...marca("hora")}>
            {horas.map((h) => <option key={h} value={h}>{hora12(h)}</option>)}
          </select>
        ) : (
          <p className="app-nota" id="c-hora">No quedan espacios libres ese día para este servicio.</p>
        )}
        {falta("hora")}
        <label className="app-check">
          <input type="checkbox" checked={fuera} onChange={(e) => setFuera(e.target.checked)} />
          <span>Anotarla a otra hora, fuera del horario</span>
        </label>
      </div>
      <div className="par">
        <div>
          <label htmlFor="c-nombre">Nombre</label>
          <input id="c-nombre" name="nombre" autoComplete="off" {...marca("nombre")} />
          {falta("nombre")}
        </div>
        <div>
          <label htmlFor="c-telefono">Teléfono</label>
          <input id="c-telefono" name="telefono" type="tel" inputMode="tel" placeholder="8888-8888" {...marca("telefono")} />
          {falta("telefono")}
        </div>
      </div>
      <div>
        <label htmlFor="c-notas">Notas (opcional)</label>
        <input id="c-notas" name="notas" maxLength={300} />
      </div>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ? "Cita anotada." : ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Guardando…" : "Anotar cita"}</button>
    </form>
  );
}
