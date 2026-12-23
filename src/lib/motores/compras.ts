// Compras: descuenta lo vendido, avisa qué se acaba y arma la orden al proveedor.
import type { Product } from "@/app/demos/inventario/inventory";
import { colones } from "./fechas.ts";

const redondear = (n: number) => Math.round(n * 1000) / 1000;

/** `signo` -1 descuenta; +1 devuelve (pedido cancelado). Puede quedar negativo:
 * significa que se vendió más de lo registrado y hay que contar. */
export function mover(productos: Product[], cantidades: Record<string, number>, signo: 1 | -1): Product[] {
  return productos.map((p) =>
    cantidades[p.key] ? { ...p, existencias: redondear(p.existencias + signo * cantidades[p.key]) } : p,
  );
}

export type Minimos = Record<string, number>;

export const porAcabarse = (productos: Product[], minimos: Minimos) =>
  productos.filter((p) => minimos[p.key] != null && p.existencias <= minimos[p.key]);

const conUnidad = (cantidad: number, unidad: string) =>
  `${cantidad} ${cantidad !== 1 && /^(paquete|bolsa|caja|saco)$/.test(unidad) ? `${unidad}s` : unidad}`;

export type Orden = {
  proveedor: string;
  lineas: { nombre: string; pedir: string; cantidad: number; costo: number | null }[];
  estimado: number;
  mensaje: string;
};

/** Una orden por proveedor. Pide lo necesario para volver al doble del mínimo. */
export function ordenesDeCompra(productos: Product[], minimos: Minimos, negocio: string): Orden[] {
  const grupos = new Map<string, Product[]>();
  for (const p of porAcabarse(productos, minimos)) {
    const quien = p.proveedor ?? "Sin proveedor";
    grupos.set(quien, [...(grupos.get(quien) ?? []), p]);
  }
  return [...grupos].map(([proveedor, lista]) => {
    const lineas = lista.map((p) => {
      const cantidad = Math.max(1, Math.ceil(minimos[p.key] * 2 - p.existencias));
      return { nombre: p.nombre, pedir: conUnidad(cantidad, p.unidad), cantidad, costo: p.ultimoCosto };
    });
    const estimado = lineas.reduce((s, l) => s + l.cantidad * (l.costo ?? 0), 0);
    const mensaje = [
      `Hola, les escribe ${negocio}. Quiero hacer este pedido:`,
      ...lineas.map((l) => `- ${l.pedir} de ${l.nombre}`),
      "¿Me confirman el precio y el día de entrega? Gracias.",
    ].join("\n");
    return { proveedor, lineas, estimado, mensaje };
  });
}

export const verEstimado = (o: Orden) => (o.estimado > 0 ? `Cerca de ${colones(o.estimado)}` : "Sin costos registrados");
