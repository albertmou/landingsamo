"use client";

import { useActionState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { guardarAvisos, type Estado } from "../marketing-acciones";

export default function AvisosForm({ avisos, disponible }: { avisos: { recordatorios?: boolean; pedidos?: boolean }; disponible: boolean }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(guardarAvisos, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
      <fieldset disabled={!disponible}>
        <legend className="sr-only">Mensajes automáticos</legend>
        <label className="app-check">
          <input type="checkbox" name="recordatorios" value="si" defaultChecked={avisos.recordatorios} />
          <span>Recordarles a mis clientes su cita, el día antes a las 9 a. m.</span>
        </label>
        <label className="app-check">
          <input type="checkbox" name="pedidos" value="si" defaultChecked={avisos.pedidos} />
          <span>Avisarme por WhatsApp cuando entra un pedido por el catálogo</span>
        </label>
      </fieldset>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ? "Avisos guardados." : ""}</p>
      {disponible && <button type="submit" className="btn btn-primary" disabled={enviando}>Guardar avisos</button>}
    </form>
  );
}
