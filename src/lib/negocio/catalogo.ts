// Reglas del catálogo y los pedidos que no dependen de la base de datos.
import { colones } from "../motores/fechas.ts";

export type ArticuloPublico = { id: string; nombre: string; descripcion: string | null; categoria: string | null; precio: number };
export type LineaPedido = { articuloId: string; nombre: string; cantidad: number; precio: number };
export type Receta = { producto: string; cantidad: number }[];

export const MAX_POR_ARTICULO = 50;

export function revisarArticulo(e: { nombre?: unknown; precio?: unknown; categoria?: unknown; descripcion?: unknown }):
  | { ok: true; datos: { nombre: string; precio: number; categoria: string | null; descripcion: string | null } }
  | { ok: false; errores: Partial<Record<string, string>> } {
  const limpio = (v: unknown) => String(v ?? "").trim().replace(/\s+/g, " ");
  const nombre = limpio(e.nombre);
  const categoria = limpio(e.categoria);
  const descripcion = limpio(e.descripcion);
  const precio = Number(String(e.precio ?? "").replace(/\s/g, "").replace(",", "."));
  const errores: Partial<Record<string, string>> = {};
  if (!nombre) errores.nombre = "Escribí el nombre del producto.";
  else if (nombre.length > 120) errores.nombre = "Usá menos de 120 letras.";
  if (String(e.precio ?? "").trim() === "" || !Number.isFinite(precio) || precio < 0) errores.precio = "Escribí el precio en colones.";
  else if (precio > 10_000_000) errores.precio = "Ese precio es demasiado alto. Revisalo.";
  if (categoria.length > 40) errores.categoria = "Usá menos de 40 letras.";
  if (descripcion.length > 200) errores.descripcion = "Usá menos de 200 letras.";
  if (Object.keys(errores).length) return { ok: false, errores };
  return { ok: true, datos: { nombre, precio: Math.round(precio * 100) / 100, categoria: categoria || null, descripcion: descripcion || null } };
}

/** La receta viene del formulario como pares producto[i] / cantidad[i]; se ignoran filas vacías. */
export function recetaDesdeFormulario(productos: unknown[], cantidades: unknown[], validos: string[]): Receta {
  const total = new Map<string, number>();
  productos.forEach((p, i) => {
    const clave = String(p ?? "");
    const cantidad = Number(String(cantidades[i] ?? "").replace(",", "."));
    if (validos.includes(clave) && Number.isFinite(cantidad) && cantidad > 0) total.set(clave, (total.get(clave) ?? 0) + cantidad);
  });
  return [...total].map(([producto, cantidad]) => ({ producto, cantidad }));
}

export function porCategoria<T extends { categoria: string | null }>(articulos: T[]): [string, T[]][] {
  const grupos = new Map<string, T[]>();
  for (const a of articulos) {
    const c = a.categoria?.trim() || "Productos";
    grupos.set(c, [...(grupos.get(c) ?? []), a]);
  }
  return [...grupos];
}

export const totalCarrito = (catalogo: ArticuloPublico[], carrito: Record<string, number>) =>
  catalogo.reduce((s, a) => s + (carrito[a.id] ?? 0) * a.precio, 0);

/** Lo que se manda a crear_pedido_publico: solo ids y cantidades, nunca precios. */
export const lineasDelCarrito = (carrito: Record<string, number>) =>
  Object.entries(carrito)
    .filter(([, c]) => Number.isInteger(c) && c > 0)
    .map(([articulo_id, cantidad]) => ({ articulo_id, cantidad: Math.min(cantidad, MAX_POR_ARTICULO) }));

export function mensajeDelPedido(p: { negocio: string; lineas: LineaPedido[]; total: number; nombre: string; notas: string }) {
  return [
    `Hola ${p.negocio}, acabo de hacer un pedido en Deep:`,
    ...p.lineas.map((l) => `- ${l.cantidad} x ${l.nombre} (${colones(l.cantidad * l.precio)})`),
    `Total: ${colones(p.total)}`,
    `A nombre de: ${p.nombre}`,
    p.notas ? `Notas: ${p.notas}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export const enlaceCatalogo = (origen: string, slug: string) => `${origen.replace(/\/$/, "")}/n/${slug}`;

export const ESTADOS = {
  nuevo: { nombre: "Nuevo", accion: "Aceptar y preparar" },
  preparando: { nombre: "Preparando", accion: "Ya está listo" },
  listo: { nombre: "Listo", accion: "Entregado" },
  entregado: { nombre: "Entregado", accion: null },
  cancelado: { nombre: "Cancelado", accion: null },
} as const;
export type EstadoPedido = keyof typeof ESTADOS;
