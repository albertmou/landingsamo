"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { canjearCupon, type EstadoCupon } from "./panel-acciones";

export default function CanjearCupon() {
  const [clave, setClave] = useState(0);
  const [estado, accion, enviando] = useActionState<EstadoCupon, FormData>(async (p, f) => {
    const r = await canjearCupon(p, f);
    if (r.ok) setClave((k) => k + 1);
    return r;
  }, {});
  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="app-buscar" noValidate key={clave}>
      <label htmlFor="k-codigo" className="sr-only">Código del cupón</label>
      <input id="k-codigo" name="codigo" placeholder="Código del cupón, por ejemplo CUM7K2P" autoCapitalize="characters" autoComplete="off"
        aria-describedby="k-resultado" />
      <button type="submit" className="btn btn-sm" disabled={enviando}>{enviando ? "Revisando…" : "Canjear"}</button>
      <p id="k-resultado" role="status" className={estado.ok ? "app-aviso" : estado.error ? "falta" : "sr-only"}>{estado.ok ?? estado.error ?? ""}</p>
    </form>
  );
}
