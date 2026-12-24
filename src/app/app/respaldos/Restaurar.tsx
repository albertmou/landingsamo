"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { revisarRespaldo } from "@/lib/negocio/panel";
import { restaurarArchivo, type EstadoRestaurar } from "../panel-acciones";

export default function Restaurar() {
  const [resumen, setResumen] = useState<{ ok: boolean; texto: string } | null>(null);
  const [estado, accion, enviando] = useActionState<EstadoRestaurar, FormData>(restaurarArchivo, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
      <div>
        <label htmlFor="r-archivo">Archivo de respaldo (.json)</label>
        <input id="r-archivo" name="archivo" type="file" accept="application/json,.json" aria-describedby="r-resumen"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return setResumen(null);
            const r = revisarRespaldo(await f.text());
            setResumen(r.ok ? { ok: true, texto: r.resumen } : { ok: false, texto: r.error });
          }} />
        {resumen && <p id="r-resumen" className={resumen.ok ? "app-dato" : "falta"}>{resumen.texto}</p>}
      </div>
      <label className="app-check">
        <input type="checkbox" name="confirmo" value="si" />
        <span>Entiendo que los datos actuales se reemplazan por los del respaldo</span>
      </label>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ?? ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando || resumen?.ok === false}>{enviando ? "Restaurando…" : "Restaurar este respaldo"}</button>
    </form>
  );
}
