"use client";

import { useActionState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { crearNegocio, type Estado } from "./acciones";

export default function CrearNegocio() {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(crearNegocio, {});
  const error = (campo: string) =>
    estado.errores?.[campo] && (
      <p className="falta" id={`n-${campo}-falta`}>
        {estado.errores[campo]}
      </p>
    );
  const marcar = (campo: string) => ({
    "aria-invalid": estado.errores?.[campo] ? true : undefined,
    "aria-describedby": estado.errores?.[campo] ? `n-${campo}-falta` : undefined,
  });

  return (
    <section className="tarjeta" aria-labelledby="crear-titulo">
      <h1 id="crear-titulo">Creá tu negocio</h1>
      <p className="lead">Con esto arrancás. Después podés invitar a tu equipo y cargar tus productos.</p>
      <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
        <div>
          <label htmlFor="n-nombre">Nombre del negocio</label>
          <input id="n-nombre" name="nombre" required autoComplete="organization" {...marcar("nombre")} />
          {error("nombre")}
        </div>
        <div>
          <label htmlFor="n-tipo">Tipo de negocio</label>
          <select id="n-tipo" name="tipo" required defaultValue="" {...marcar("tipo")}>
            <option value="" disabled>
              Elegí una opción
            </option>
            {Object.entries(TIPOS_NEGOCIO).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombre}
              </option>
            ))}
          </select>
          {error("tipo")}
        </div>
        <div>
          <label htmlFor="n-telefono">WhatsApp del negocio (opcional)</label>
          <input id="n-telefono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" placeholder="8888-8888" {...marcar("telefono")} />
          {error("telefono")}
        </div>
        {estado.error && (
          <p className="falta" role="alert">
            {estado.error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? "Creando…" : "Crear mi negocio"}
        </button>
      </form>
    </section>
  );
}
