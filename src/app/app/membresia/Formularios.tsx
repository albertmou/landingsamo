"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { elegirPlan, reportarPago, type Estado } from "../cobros-acciones";

export function ElegirPlan({ plan, nombre, actual }: { plan: string; nombre: string; actual: boolean }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(elegirPlan, {});
  return actual ? <span className="app-etiqueta" data-mensaje="enviado">Tu plan</span> : (
    <form onSubmit={enviarSinReiniciar(accion)}>
      <input type="hidden" name="plan" value={plan} />
      <button type="submit" className="btn btn-sm" disabled={enviando}>Cambiar a {nombre}</button>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
    </form>
  );
}

export function ReportarPago() {
  const [clave, setClave] = useState(0);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(async (p, f) => {
    const r = await reportarPago(p, f);
    if (r.ok) setClave((k) => k + 1);
    return r;
  }, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate key={clave}>
      <div>
        <label htmlFor="pg-ref">Número de comprobante del SINPE</label>
        <input id="pg-ref" name="referencia" inputMode="numeric" autoComplete="off" placeholder="Aparece en el mensaje de tu banco" aria-describedby="pg-ayuda" />
        <p id="pg-ayuda" className="app-dato">Deep lo revisa contra el depósito y activa tu mes.</p>
      </div>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ?? ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Enviando…" : "Ya pagué"}</button>
    </form>
  );
}
