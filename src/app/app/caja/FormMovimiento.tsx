"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { EXPENSE_CATEGORIES } from "@/app/demos/caja/insights";
import { anotarMovimiento, type EstadoForm } from "../negocio-acciones";

export default function FormMovimiento({ hoy }: { hoy: string }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(anotarMovimiento, {});
  const [tipo, setTipo] = useState<"venta" | "gasto">("venta");
  const formulario = useRef<HTMLFormElement>(null);
  const concepto = useRef<HTMLInputElement>(null);

  // Después de anotar, el formulario queda listo para el siguiente movimiento.
  useEffect(() => {
    if (estado.ok) concepto.current?.focus();
  }, [estado]);

  const falta = (c: string) =>
    estado.errores?.[c] && (
      <p className="falta" id={`m-${c}-falta`}>
        {estado.errores[c]}
      </p>
    );
  const marca = (c: string) => ({
    "aria-invalid": estado.errores?.[c] ? true : undefined,
    "aria-describedby": estado.errores?.[c] ? `m-${c}-falta` : undefined,
  });

  return (
    <form ref={formulario} action={accion} className="hoja app-formulario" noValidate>
      <fieldset className="app-tipo">
        <legend>¿Qué querés anotar?</legend>
        {(["venta", "gasto"] as const).map((t) => (
          <label key={t} className={tipo === t ? "activo" : ""}>
            <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} />
            {t === "venta" ? "Venta" : "Gasto"}
          </label>
        ))}
      </fieldset>
      <div className="par">
        <div>
          <label htmlFor="m-concepto">{tipo === "venta" ? "¿Qué vendiste?" : "¿En qué gastaste?"}</label>
          <input id="m-concepto" ref={concepto} name="concepto" required placeholder={tipo === "venta" ? "Ventas del día" : "Compra de pollo"} {...marca("concepto")} />
          {falta("concepto")}
        </div>
        <div>
          <label htmlFor="m-monto">Monto (₡)</label>
          <input id="m-monto" name="monto" inputMode="decimal" required placeholder="12 500" {...marca("monto")} />
          {falta("monto")}
        </div>
      </div>
      <div className="par">
        <div>
          <label htmlFor="m-fecha">Fecha</label>
          <input id="m-fecha" name="fecha" type="date" defaultValue={hoy} required {...marca("fecha")} />
          {falta("fecha")}
        </div>
        {tipo === "gasto" && (
          <div>
            <label htmlFor="m-categoria">Categoría</label>
            <select id="m-categoria" name="categoria" defaultValue="Insumos y mercadería" {...marca("categoria")}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            {falta("categoria")}
          </div>
        )}
      </div>
      {estado.error && (
        <p className="falta" role="alert">
          {estado.error}
        </p>
      )}
      <p role="status" className="sr-only">
        {estado.ok ? "Anotado." : ""}
      </p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>
        {enviando ? "Anotando…" : tipo === "venta" ? "Anotar venta" : "Anotar gasto"}
      </button>
    </form>
  );
}
