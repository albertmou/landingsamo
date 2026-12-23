// Pedidos y catálogo: arma el pedido con los precios del catálogo y su mensaje.
import { colones, type Momento } from "./fechas.ts";

export type Articulo = { id: string; name: string; price: number };
export type Linea = { articuloId: string; nombre: string; cantidad: number; precio: number };
export type EstadoPedido = "nuevo" | "preparando" | "listo" | "entregado" | "cancelado";

export type Pedido = {
  id: string;
  fecha: string;
  hora: string;
  nombre: string;
  telefono: string; // vacío si no lo dejó
  acepta?: true; // pidió recibir promociones
  lineas: Linea[];
  notas: string;
  total: number;
  estado: EstadoPedido;
};

/** Los precios salen del catálogo, nunca de lo que mande el navegador del cliente. */
export function crearPedido(
  catalogo: Articulo[],
  carrito: Record<string, number>,
  datos: { id: string; nombre: string; telefono: string; notas: string; acepta?: true },
  ahora: Momento,
): Pedido {
  const lineas = catalogo
    .filter((a) => Number.isInteger(carrito[a.id]) && carrito[a.id] > 0)
    .map((a) => ({ articuloId: a.id, nombre: a.name, cantidad: carrito[a.id], precio: a.price }));
  if (!lineas.length) throw new Error("El pedido está vacío.");
  return {
    ...ahora,
    ...datos,
    nombre: datos.nombre.trim() || "Sin nombre",
    notas: datos.notas.trim(),
    lineas,
    total: lineas.reduce((s, l) => s + l.cantidad * l.precio, 0),
    estado: "nuevo",
  };
}

export function mensajePedido(p: Pedido, negocio: string) {
  return [
    `Hola ${negocio}, quiero hacer un pedido:`,
    ...p.lineas.map((l) => `- ${l.cantidad} x ${l.nombre} (${colones(l.cantidad * l.precio)})`),
    `Total: ${colones(p.total)}`,
    p.nombre !== "Sin nombre" ? `A nombre de: ${p.nombre}` : "",
    p.notas ? `Notas: ${p.notas}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const SIGUIENTE: Partial<Record<EstadoPedido, EstadoPedido>> = {
  nuevo: "preparando",
  preparando: "listo",
  listo: "entregado",
};
export const siguienteEstado = (p: Pedido) => SIGUIENTE[p.estado];

/** Qué gasta cada artículo: clave del producto en el inventario y cantidad. */
export type Recetas = Record<string, { producto: string; cantidad: number }[]>;

export function consumo(p: Pedido, recetas: Recetas): Record<string, number> {
  const total: Record<string, number> = {};
  for (const l of p.lineas)
    for (const r of recetas[l.articuloId] ?? []) total[r.producto] = (total[r.producto] ?? 0) + r.cantidad * l.cantidad;
  return total;
}
