"use client";

import { useRef } from "react";
import { elegirNegocio } from "@/app/app/acciones";

// Selector para quien es miembro de más de un negocio: cambia al elegir.
export default function ElegirNegocio({ negocios, actual }: { negocios: { id: string; nombre: string }[]; actual: string }) {
  const formulario = useRef<HTMLFormElement>(null);
  return (
    <form ref={formulario} action={elegirNegocio} className="app-elegir">
      <label htmlFor="negocio-actual" className="sr-only">
        Negocio abierto
      </label>
      <select id="negocio-actual" name="id" defaultValue={actual} onChange={() => formulario.current?.requestSubmit()}>
        {negocios.map((n) => (
          <option key={n.id} value={n.id}>
            {n.nombre}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="btn btn-sm">
          Abrir
        </button>
      </noscript>
    </form>
  );
}
