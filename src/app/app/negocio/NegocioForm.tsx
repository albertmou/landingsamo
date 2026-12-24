"use client";

import { useActionState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { guardarNegocio, type EstadoNegocio } from "../panel-acciones";

export default function NegocioForm({ inicial }: { inicial: { nombre: string; tipo: string; telefono: string } }) {
  const [estado, accion, enviando] = useActionState<EstadoNegocio, FormData>(guardarNegocio, {});
  const marca = (c: string) => ({ "aria-invalid": estado.errores?.[c] ? true : undefined, "aria-describedby": estado.errores?.[c] ? `g-${c}-falta` : undefined });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`g-${c}-falta`}>{estado.errores[c]}</p>;
  const tel = inicial.telefono ? `${inicial.telefono.slice(0, 4)}-${inicial.telefono.slice(4)}` : "";
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
      <div className="par">
        <div>
          <label htmlFor="g-nombre">Nombre</label>
          <input id="g-nombre" name="nombre" defaultValue={inicial.nombre} autoComplete="organization" {...marca("nombre")} />
          {falta("nombre")}
        </div>
        <div>
          <label htmlFor="g-tipo">Tipo</label>
          <select id="g-tipo" name="tipo" defaultValue={inicial.tipo} {...marca("tipo")}>
            {Object.entries(TIPOS_NEGOCIO).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
          {falta("tipo")}
        </div>
      </div>
      <div>
        <label htmlFor="g-telefono">WhatsApp del negocio</label>
        <input id="g-telefono" name="telefono" type="tel" inputMode="tel" defaultValue={tel} placeholder="8888-8888" {...marca("telefono")} />
        {falta("telefono")}
        <p className="app-dato">Aparece en el catálogo y en la agenda para que tus clientes te escriban.</p>
      </div>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ? "Datos guardados." : ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Guardando…" : "Guardar datos"}</button>
    </form>
  );
}
