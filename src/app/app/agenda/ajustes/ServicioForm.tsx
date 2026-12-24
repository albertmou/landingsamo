"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { guardarServicio, type Estado } from "../../agenda-acciones";

const DURACIONES = [15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240];

export default function ServicioForm({ inicial, alGuardar }: { inicial?: { id: string; nombre: string; minutos: number; precio: number }; alGuardar?: () => void }) {
  const [clave, setClave] = useState(0);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(async (p, f) => {
    const r = await guardarServicio(p, f);
    if (r.ok) { if (!inicial) setClave((k) => k + 1); alGuardar?.(); }
    return r;
  }, {});
  const pre = inicial ? `s-${inicial.id.slice(0, 8)}` : "s-nuevo";
  const marca = (c: string) => ({ "aria-invalid": estado.errores?.[c] ? true : undefined, "aria-describedby": estado.errores?.[c] ? `${pre}-${c}-falta` : undefined });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`${pre}-${c}-falta`}>{estado.errores[c]}</p>;
  const opciones = inicial && !DURACIONES.includes(inicial.minutos) ? [...DURACIONES, inicial.minutos].sort((a, b) => a - b) : DURACIONES;

  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate key={clave}>
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <div>
        <label htmlFor={`${pre}-nombre`}>Servicio</label>
        <input id={`${pre}-nombre`} name="nombre" defaultValue={inicial?.nombre} placeholder="Corte de cabello" {...marca("nombre")} />
        {falta("nombre")}
      </div>
      <div className="par">
        <div>
          <label htmlFor={`${pre}-minutos`}>Duración</label>
          <select id={`${pre}-minutos`} name="minutos" defaultValue={inicial?.minutos ?? 30} {...marca("minutos")}>
            {opciones.map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`}</option>)}
          </select>
          {falta("minutos")}
        </div>
        <div>
          <label htmlFor={`${pre}-precio`}>Precio (₡)</label>
          <input id={`${pre}-precio`} name="precio" inputMode="decimal" defaultValue={inicial?.precio} placeholder="6 000" {...marca("precio")} />
          {falta("precio")}
        </div>
      </div>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Guardando…" : inicial ? "Guardar cambios" : "Agregar servicio"}</button>
    </form>
  );
}
