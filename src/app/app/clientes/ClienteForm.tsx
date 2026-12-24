"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { useRouter } from "next/navigation";
import { guardarCliente, type Estado } from "../agenda-acciones";

type Inicial = { id: string; nombre: string; telefono: string; cumple: string | null; acepta: boolean };

export default function ClienteForm({ inicial }: { inicial?: Inicial }) {
  const router = useRouter();
  const [clave, setClave] = useState(0);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(async (p, f) => {
    const r = await guardarCliente(p, f);
    if (r.ok && !inicial && r.id) router.push(`/app/clientes/${r.id}`);
    if (r.ok && inicial) setClave((k) => k + 1);
    return r;
  }, {});
  const pre = inicial ? "ce" : "cn";
  const marca = (c: string) => ({ "aria-invalid": estado.errores?.[c] ? true : undefined, "aria-describedby": estado.errores?.[c] ? `${pre}-${c}-falta` : undefined });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`${pre}-${c}-falta`}>{estado.errores[c]}</p>;
  // El cumpleaños se guarda como MM-DD; el campo de fecha necesita un año cualquiera.
  const cumple = inicial?.cumple ? `2000-${inicial.cumple}` : "";

  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate key={clave}>
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <div className="par">
        <div>
          <label htmlFor={`${pre}-nombre`}>Nombre</label>
          <input id={`${pre}-nombre`} name="nombre" defaultValue={inicial?.nombre} autoComplete="off" {...marca("nombre")} />
          {falta("nombre")}
        </div>
        <div>
          <label htmlFor={`${pre}-telefono`}>Teléfono</label>
          <input id={`${pre}-telefono`} name="telefono" type="tel" inputMode="tel" defaultValue={inicial ? `${inicial.telefono.slice(0, 4)}-${inicial.telefono.slice(4)}` : undefined} placeholder="8888-8888" {...marca("telefono")} />
          {falta("telefono")}
        </div>
      </div>
      <div className="par">
        <div>
          <label htmlFor={`${pre}-cumple`}>Cumpleaños (opcional)</label>
          <input id={`${pre}-cumple`} name="cumple" type="date" defaultValue={cumple} {...marca("cumple")} />
          {falta("cumple")}
          <p className="app-dato">Solo se guardan el día y el mes.</p>
        </div>
        <label className="app-check app-check-alto">
          <input type="checkbox" name="acepta" value="si" defaultChecked={inicial?.acepta} />
          <span>Aceptó recibir promociones por WhatsApp</span>
        </label>
      </div>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok && inicial ? "app-aviso" : "sr-only"}>{estado.ok && inicial ? "Cambios guardados." : ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Guardando…" : inicial ? "Guardar cambios" : "Agregar cliente"}</button>
    </form>
  );
}
