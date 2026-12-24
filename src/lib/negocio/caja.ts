// Puente entre las filas de la base de datos y los motores que ya usan las
// demos: así la app en la nube calcula consejos y totales con el mismo código.
import type { Entry, ExpenseCategory } from "../../app/demos/caja/insights.ts";
import { EXPENSE_CATEGORIES } from "../../app/demos/caja/insights.ts";
import type { InvoiceData } from "../facturas/schema.ts";
import { isUsableLine, normalizeUnit, productKey } from "../../app/demos/inventario/inventory.ts";

export type FilaCaja = {
  id: string;
  tipo: string;
  concepto: string;
  monto: number | string;
  fecha: string;
  categoria: string | null;
};

const esCategoria = (c: string | null): c is ExpenseCategory => (EXPENSE_CATEGORIES as readonly string[]).includes(c ?? "");

export const filasACaja = (filas: FilaCaja[]): Entry[] =>
  filas.map((f) => ({
    id: f.id,
    type: f.tipo === "venta" ? "venta" : "gasto",
    concept: f.concepto,
    amount: Number(f.monto),
    date: f.fecha,
    ...(f.tipo === "gasto" ? { category: esCategoria(f.categoria) ? f.categoria : "Otros" } : {}),
  }));

/** Fecha de hoy en Costa Rica (el servidor corre en UTC). */
export function hoyCR(ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" }).format(ahora);
}

/** Mes válido (YYYY-MM) o el actual en Costa Rica. */
export function mesValido(valor: unknown, ahora = new Date()): string {
  const v = String(valor ?? "");
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : hoyCR(ahora).slice(0, 7);
}

/** Rango para consultar un mes junto con el anterior (los consejos comparan ambos). */
export function rangoConAnterior(mes: string): { desde: string; hasta: string } {
  const [y, m] = mes.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const anterior = new Date(Date.UTC(y, m - 2, 1));
  const siguiente = new Date(Date.UTC(y, m, 1));
  return {
    desde: `${anterior.getUTCFullYear()}-${pad(anterior.getUTCMonth() + 1)}-01`,
    hasta: `${siguiente.getUTCFullYear()}-${pad(siguiente.getUTCMonth() + 1)}-01`,
  };
}

export function totales(entries: Entry[], mes: string) {
  const delMes = entries.filter((e) => e.date.startsWith(mes));
  const ventas = delMes.filter((e) => e.type === "venta").reduce((s, e) => s + e.amount, 0);
  const gastos = delMes.filter((e) => e.type === "gasto").reduce((s, e) => s + e.amount, 0);
  return { ventas, gastos, utilidad: ventas - gastos, margen: ventas > 0 ? Math.round(((ventas - gastos) / ventas) * 100) : 0 };
}

/** CSV del mes para el contador. Con BOM para que Excel lea bien tildes y ₡. */
export function csvCaja(entries: Entry[], mes: string): string {
  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const filas = entries
    .filter((e) => e.date.startsWith(mes))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => [e.date, e.type, escape(e.type === "gasto" ? e.category ?? "Otros" : ""), escape(e.concept), e.amount].join(","));
  return "\uFEFF" + ["fecha,tipo,categoria,concepto,monto", ...filas].join("\r\n");
}

export type LineaInventario = { clave: string; nombre: string; unidad: string; cantidad: number; costo: number | null };

/** Las líneas de una factura revisada, listas para sumar al inventario. */
export function lineasParaInventario(f: InvoiceData): LineaInventario[] {
  return f.lineas.filter(isUsableLine).map((l) => ({
    clave: productKey(l.descripcion, l.unidad),
    nombre: l.descripcion.trim(),
    unidad: normalizeUnit(l.unidad),
    cantidad: l.cantidad ?? 0,
    costo: l.precio_unitario ?? (l.total != null && l.cantidad ? Math.round((l.total / l.cantidad) * 100) / 100 : null),
  }));
}

export type DatosMovimiento = { tipo: "venta" | "gasto"; concepto: string; monto: number; fecha: string; categoria: ExpenseCategory | null };

/** Revisa el formulario de "anotar en la caja". */
export function revisarMovimiento(e: { tipo?: unknown; concepto?: unknown; monto?: unknown; fecha?: unknown; categoria?: unknown }):
  | { ok: true; datos: DatosMovimiento }
  | { ok: false; errores: Partial<Record<string, string>> } {
  const errores: Partial<Record<string, string>> = {};
  const tipo = e.tipo === "gasto" ? "gasto" : e.tipo === "venta" ? "venta" : null;
  const concepto = String(e.concepto ?? "").trim().replace(/\s+/g, " ");
  const monto = Number(String(e.monto ?? "").replace(/\s/g, "").replace(",", "."));
  const fecha = String(e.fecha ?? "");
  const categoria = String(e.categoria ?? "");
  if (!tipo) errores.tipo = "Elegí si es venta o gasto.";
  if (!concepto) errores.concepto = "Escribí qué fue.";
  else if (concepto.length > 160) errores.concepto = "Usá menos de 160 letras.";
  if (!Number.isFinite(monto) || monto <= 0) errores.monto = "Escribí un monto mayor que cero.";
  else if (monto > 1_000_000_000) errores.monto = "Ese monto es demasiado grande. Revisalo.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) errores.fecha = "Elegí una fecha.";
  if (tipo === "gasto" && !esCategoria(categoria)) errores.categoria = "Elegí la categoría del gasto.";
  if (Object.keys(errores).length || !tipo) return { ok: false, errores };
  return {
    ok: true,
    datos: { tipo, concepto, monto: Math.round(monto * 100) / 100, fecha, categoria: tipo === "gasto" ? (categoria as ExpenseCategory) : null },
  };
}
