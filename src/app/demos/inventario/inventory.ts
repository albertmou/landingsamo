import type { InvoiceData, InvoiceLine } from "@/lib/facturas/schema";

// Inventario de la demo: cada producto acumula lo comprado en las facturas.
// Un producto se identifica por su nombre y unidad normalizados, para que
// "PAN HAMBURGUESA x 8" (paquete) y "Pan hamburguesa x 8" (paq) sean el mismo.

export type Product = {
  key: string;
  nombre: string;
  unidad: string;
  existencias: number;
  ultimoCosto: number | null; // precio unitario de la última compra
  proveedor: string | null;
  actualizado: string; // YYYY-MM-DD
};

const UNIT_ALIASES: Record<string, string> = {
  unidad: "unid",
  unidades: "unid",
  und: "unid",
  un: "unid",
  u: "unid",
  paq: "paquete",
  paquetes: "paquete",
  pq: "paquete",
  kilo: "kg",
  kilos: "kg",
  kgs: "kg",
  gr: "g",
  grs: "g",
  gramos: "g",
  lt: "l",
  lts: "l",
  litro: "l",
  litros: "l",
  bolsas: "bolsa",
  cajas: "caja",
  sacos: "saco",
};

const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const normalizeUnit = (unit: string | null) => {
  const u = strip(unit ?? "").replace(/\.$/, "");
  if (!u) return "unid";
  return UNIT_ALIASES[u] ?? u;
};

export const productKey = (descripcion: string, unidad: string | null) =>
  `${strip(descripcion)}|${normalizeUnit(unidad)}`;

// Una línea sirve para el inventario si tiene descripción y cantidad positiva.
export const isUsableLine = (l: InvoiceLine) => l.descripcion.trim() !== "" && (l.cantidad ?? 0) > 0;

export function applyInvoice(products: Product[], invoice: InvoiceData, today: string): Product[] {
  const byKey = new Map(products.map((p) => [p.key, { ...p }]));
  const date = invoice.fecha ?? today;
  for (const line of invoice.lineas.filter(isUsableLine)) {
    const key = productKey(line.descripcion, line.unidad);
    const unitCost =
      line.precio_unitario ?? (line.total != null && line.cantidad ? line.total / line.cantidad : null);
    const existing = byKey.get(key);
    if (existing) {
      existing.existencias += line.cantidad ?? 0;
      if (unitCost != null) existing.ultimoCosto = unitCost;
      existing.proveedor = invoice.proveedor ?? existing.proveedor;
      existing.actualizado = date > existing.actualizado ? date : existing.actualizado;
    } else {
      byKey.set(key, {
        key,
        nombre: line.descripcion.trim(),
        unidad: normalizeUnit(line.unidad),
        existencias: line.cantidad ?? 0,
        ultimoCosto: unitCost,
        proveedor: invoice.proveedor,
        actualizado: date,
      });
    }
  }
  return [...byKey.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// Revisión de la transcripción: avisos para que la persona confirme números.
export function checkTotals(invoice: InvoiceData): string[] {
  const warnings: string[] = [];
  invoice.lineas.forEach((l, i) => {
    if (l.cantidad != null && l.precio_unitario != null && l.total != null) {
      const expected = l.cantidad * l.precio_unitario;
      if (Math.abs(expected - l.total) > Math.max(1, l.total * 0.02)) {
        warnings.push(`Línea ${i + 1}: cantidad × precio no da el total de la línea.`);
      }
    }
    if (l.descripcion.trim() && (l.cantidad == null || l.cantidad <= 0)) {
      warnings.push(`Línea ${i + 1}: falta la cantidad; no se sumará al inventario.`);
    }
  });
  const sumLines = invoice.lineas.reduce((s, l) => s + (l.total ?? 0), 0);
  const reference = invoice.subtotal ?? (invoice.total != null ? invoice.total - (invoice.impuesto ?? 0) + (invoice.descuento ?? 0) : null);
  if (reference != null && invoice.lineas.length > 0 && Math.abs(sumLines - reference) > Math.max(1, reference * 0.01)) {
    warnings.push("La suma de las líneas no coincide con el subtotal de la factura. Puede faltar o sobrar una línea.");
  }
  return warnings;
}
