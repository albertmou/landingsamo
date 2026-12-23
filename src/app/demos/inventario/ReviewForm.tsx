"use client";

import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import type { InvoiceData, InvoiceLine } from "@/lib/facturas/schema";
import { checkTotals } from "./inventory";

const field = "field w-full p-2.5 rounded-[3px] text-sm text-[var(--paper)]";
const labelCls = "block text-[12px] text-[var(--paper-dim)] mb-1";

const emptyLine = (): InvoiceLine => ({
  descripcion: "",
  cantidad: null,
  unidad: "unid",
  precio_unitario: null,
  total: null,
});

// Un número vacío en el formulario es null (dato que falta), no cero.
const toNum = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
const fromNum = (n: number | null) => (n == null ? "" : String(n));

export default function ReviewForm({
  data,
  onChange,
}: {
  data: InvoiceData;
  onChange: (data: InvoiceData) => void;
}) {
  const set = <K extends keyof InvoiceData>(key: K, value: InvoiceData[K]) => onChange({ ...data, [key]: value });
  const setLine = (i: number, patch: Partial<InvoiceLine>) => {
    const lineas = data.lineas.map((l, j) => {
      if (j !== i) return l;
      const next = { ...l, ...patch };
      // Si cambia cantidad o precio, se recalcula el total de la línea.
      if (("cantidad" in patch || "precio_unitario" in patch) && next.cantidad != null && next.precio_unitario != null) {
        next.total = Math.round(next.cantidad * next.precio_unitario * 100) / 100;
      }
      return next;
    });
    set("lineas", lineas);
  };
  const warnings = checkTotals(data);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="f-proveedor" className={labelCls}>
            Proveedor
          </label>
          <input
            id="f-proveedor"
            value={data.proveedor ?? ""}
            onChange={(e) => set("proveedor", e.target.value || null)}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="f-numero" className={labelCls}>
            Número de factura
          </label>
          <input
            id="f-numero"
            value={data.numero ?? ""}
            onChange={(e) => set("numero", e.target.value || null)}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="f-fecha" className={labelCls}>
            Fecha
          </label>
          <input
            id="f-fecha"
            type="date"
            value={data.fecha ?? ""}
            onChange={(e) => set("fecha", e.target.value || null)}
            className={field}
          />
        </div>
      </div>

      <fieldset>
        <legend className="font-display text-[22px] leading-tight mb-3">
          Productos <span className="text-[14px] text-[var(--paper-dim)] font-body">({data.lineas.length})</span>
        </legend>
        <ol className="space-y-3">
          {data.lineas.map((l, i) => (
            <li key={i} className="rounded-[3px] border border-[var(--line)] bg-[var(--ink)] p-2.5 sm:p-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor={`l-desc-${i}`} className={labelCls}>
                    Producto {i + 1}
                  </label>
                  <input
                    id={`l-desc-${i}`}
                    value={l.descripcion}
                    onChange={(e) => setLine(i, { descripcion: e.target.value })}
                    className={field}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Quitar producto ${i + 1}`}
                  onClick={() => set("lineas", data.lineas.filter((_, j) => j !== i))}
                  className="h-[42px] w-[42px] grid place-items-center rounded-[3px] border border-[var(--line)] text-[var(--paper-dim)] hover:text-[var(--paper)] hover:border-[var(--bug)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label htmlFor={`l-cant-${i}`} className={labelCls}>
                    Cantidad
                  </label>
                  <input
                    id={`l-cant-${i}`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={fromNum(l.cantidad)}
                    onChange={(e) => setLine(i, { cantidad: toNum(e.target.value) })}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor={`l-unid-${i}`} className={labelCls}>
                    Unidad
                  </label>
                  <input
                    id={`l-unid-${i}`}
                    value={l.unidad ?? ""}
                    onChange={(e) => setLine(i, { unidad: e.target.value || null })}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor={`l-precio-${i}`} className={labelCls}>
                    Precio unit. (₡)
                  </label>
                  <input
                    id={`l-precio-${i}`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={fromNum(l.precio_unitario)}
                    onChange={(e) => setLine(i, { precio_unitario: toNum(e.target.value) })}
                    className={field}
                  />
                </div>
                <div>
                  <label htmlFor={`l-total-${i}`} className={labelCls}>
                    Total (₡)
                  </label>
                  <input
                    id={`l-total-${i}`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={fromNum(l.total)}
                    onChange={(e) => setLine(i, { total: toNum(e.target.value) })}
                    className={field}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => set("lineas", [...data.lineas, emptyLine()])}
          className="btn mt-3"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Agregar producto
        </button>
      </fieldset>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            ["subtotal", "Subtotal"],
            ["descuento", "Descuento"],
            ["impuesto", "Impuesto"],
            ["total", "Total"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label htmlFor={`f-${key}`} className={labelCls}>
              {label} (₡)
            </label>
            <input
              id={`f-${key}`}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={fromNum(data[key])}
              onChange={(e) => set(key, toNum(e.target.value))}
              className={field}
            />
          </div>
        ))}
      </div>

      {(warnings.length > 0 || data.observaciones) && (
        <div role="status" className="rounded-[3px] border border-[var(--warn)] bg-[var(--ink)] p-4 space-y-2">
          <p className="flex items-center gap-2 font-medium text-[var(--warn)]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Revisa antes de guardar
          </p>
          <ul className="list-disc pl-5 text-[14px] text-[var(--paper-dim)] space-y-1">
            {data.observaciones && <li>{data.observaciones}</li>}
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
