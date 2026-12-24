"use client";

import { useActionState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { extenderPiloto, rechazarPago, type Estado } from "./acciones";

export function Rechazar({ id }: { id: string }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(rechazarPago, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="app-buscar" noValidate>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`nota-${id}`}>Motivo del rechazo</label>
      <input id={`nota-${id}`} name="nota" placeholder="Motivo (lo ve el negocio)" />
      <button type="submit" className="btn btn-sm app-quitar" disabled={enviando}>Rechazar</button>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
    </form>
  );
}

export function Extender({ id }: { id: string }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(extenderPiloto, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="app-buscar" noValidate>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor="ext-dias">Días</label>
      <select id="ext-dias" name="dias" defaultValue="14">
        {[7, 14, 30, 60].map((d) => <option key={d} value={d}>{d} días</option>)}
      </select>
      <button type="submit" className="btn btn-sm" disabled={enviando}>Extender el piloto</button>
      <p role="status" className={estado.ok ? "app-aviso" : estado.error ? "falta" : "sr-only"}>{estado.ok ?? estado.error ?? ""}</p>
    </form>
  );
}
