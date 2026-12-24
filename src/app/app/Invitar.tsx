"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { Check, Copy, MessageCircle } from "lucide-react";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { invitar, type Estado } from "./acciones";

// Deep todavía no manda correos de invitación: el dueño comparte el enlace por
// WhatsApp, que es como ya se habla con su equipo.
export default function Invitar() {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(invitar, {});
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    if (!estado.enlace) return;
    await navigator.clipboard.writeText(estado.enlace);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div>
      <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
        <div className="par">
          <div>
            <label htmlFor="i-nombre">Nombre de la persona</label>
            <input
              id="i-nombre"
              name="nombre"
              required
              aria-invalid={estado.errores?.nombre ? true : undefined}
              aria-describedby={estado.errores?.nombre ? "i-nombre-falta" : undefined}
            />
            {estado.errores?.nombre && (
              <p className="falta" id="i-nombre-falta">
                {estado.errores.nombre}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="i-rol">Rol</label>
            <select id="i-rol" name="rol" defaultValue="empleado">
              <option value="empleado">Empleado: anota ventas, pedidos y citas</option>
              <option value="dueno">Dueño: ve y cambia todo</option>
            </select>
          </div>
        </div>
        {estado.error && (
          <p className="falta" role="alert">
            {estado.error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? "Creando enlace…" : "Crear enlace de invitación"}
        </button>
      </form>

      {estado.enlace && estado.mensaje && (
        <div className="app-enlace" role="status">
          <p>
            <strong>Listo.</strong> Mandale este enlace a la persona. Vence en 7 días y sirve una sola vez.
          </p>
          <p className="app-url">{estado.enlace}</p>
          <div className="botones">
            <a href={enlaceWhatsapp(estado.mensaje)} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
              <MessageCircle aria-hidden="true" /> Enviar por WhatsApp
            </a>
            <button type="button" onClick={copiar} className="btn btn-sm">
              {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copiado ? "Copiado" : "Copiar enlace"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
