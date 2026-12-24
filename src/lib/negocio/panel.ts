// Panel del día con los datos reales del negocio: lo que pasó hoy y lo que conviene hacer.
import { ordenesDeCompra } from "../motores/compras.ts";
import { cumpleaneros, type Cliente, type Ficha } from "../motores/clientes.ts";
import { colones, fechaLarga, hora12, sumarDias } from "../motores/fechas.ts";
import type { Product } from "../../app/demos/inventario/inventory.ts";

export const CUMPLE = { motivo: "Cumpleaños", descuento: 15, dias: 15 };
export const VOLVER = { motivo: "Volvé", descuento: 10, dias: 15 };

export type FilaProducto = { clave: string; nombre: string; unidad: string; existencias: number | string; minimo: number | string | null; ultimo_costo: number | string | null; proveedor: string | null };
export type CitaManana = { id: string; nombre: string; telefono: string; hora: string; servicio: string };
export type CuponVigente = { cliente_id: string; motivo: string };

export type Tarea = {
  id: string;
  tipo: "compra" | "cita" | "cumple" | "volver";
  titulo: string;
  detalle: string;
  telefono?: string;
  mensaje?: string; // listo para WhatsApp; en cumpleaños y "volvé" se completa con el cupón al prepararlo
  ref: string;
};

const nombreCorto = (n: string) => n.split(" ")[0];

export function tareasDelDia(e: {
  negocio: string;
  hoy: string;
  productos: FilaProducto[];
  citasManana: CitaManana[];
  clientes: (Cliente & { ficha: Ficha })[];
  cupones: CuponVigente[];
}): Tarea[] {
  const tareas: Tarea[] = [];
  const productos: Product[] = e.productos.map((p) => ({
    key: p.clave, nombre: p.nombre, unidad: p.unidad, existencias: Number(p.existencias),
    ultimoCosto: p.ultimo_costo == null ? null : Number(p.ultimo_costo), proveedor: p.proveedor, actualizado: "",
  }));
  const minimos = Object.fromEntries(e.productos.filter((p) => p.minimo != null && Number(p.minimo) > 0).map((p) => [p.clave, Number(p.minimo)]));
  for (const o of ordenesDeCompra(productos, minimos, e.negocio))
    tareas.push({ id: `compra-${o.proveedor}`, tipo: "compra", ref: o.proveedor, mensaje: o.mensaje,
      titulo: o.proveedor === "Sin proveedor" ? "Comprar lo que se está acabando" : `Pedirle a ${o.proveedor}`,
      detalle: o.lineas.map((l) => `${l.pedir} de ${l.nombre}`).join(", ") });

  for (const c of e.citasManana)
    tareas.push({ id: `cita-${c.id}`, tipo: "cita", ref: c.id, telefono: c.telefono,
      titulo: `Recordarle la cita a ${c.nombre}`, detalle: `Mañana a las ${hora12(c.hora.slice(0, 5))} · ${c.servicio}`,
      mensaje: `Hola ${nombreCorto(c.nombre)}, te recordamos tu cita de ${c.servicio} en ${e.negocio} mañana a las ${hora12(c.hora.slice(0, 5))} ¿Nos confirmás si venís?` });

  const tiene = (id: string, motivo: string) => e.cupones.some((k) => k.cliente_id === id && k.motivo === motivo);
  for (const { cliente: c, fecha } of cumpleaneros(e.clientes.filter((x) => x.acepta), e.hoy, 7))
    if (!tiene(c.id, CUMPLE.motivo))
      tareas.push({ id: `cumple-${c.id}`, tipo: "cumple", ref: c.id, telefono: c.telefono,
        titulo: `${c.nombre} cumple años`, detalle: fecha === e.hoy ? "Hoy" : `El ${fechaLarga(fecha)}` });

  for (const c of e.clientes)
    if (c.acepta && c.ficha.segmento === "dormido" && !tiene(c.id, VOLVER.motivo))
      tareas.push({ id: `volver-${c.id}`, tipo: "volver", ref: c.id, telefono: c.telefono,
        titulo: `Invitar a ${c.nombre} a volver`, detalle: `Lleva ${c.ficha.diasSinVenir} días sin venir` });
  return tareas;
}

/** El mensaje de cumpleaños o de "volvé", una vez que el cupón existe. */
export function mensajeConCupon(tipo: "cumple" | "volver", nombre: string, negocio: string, k: { codigo: string; descuento: number; vence: string }) {
  return tipo === "cumple"
    ? `¡Feliz cumpleaños, ${nombreCorto(nombre)}! En ${negocio} te regalamos ${k.descuento}% de descuento con el cupón ${k.codigo}. Vale hasta el ${fechaLarga(k.vence)}.`
    : `Hola ${nombreCorto(nombre)}, hace días no te vemos en ${negocio}. Te guardamos ${k.descuento}% de descuento con el cupón ${k.codigo}, hasta el ${fechaLarga(k.vence)}. ¡Te esperamos!`;
}

export type Paso = { id: string; titulo: string; href: string; hecho: boolean };

/** Primeros pasos para dejar el negocio listo. Desaparecen cuando están todos hechos. */
export function primerosPasos(e: {
  tipo: string; telefono: string | null; equipo: number; articulos: number; servicios: number; horarios: number; movimientos: number; productos: number;
}): Paso[] {
  const agenda = e.tipo === "salon" || e.tipo === "servicios";
  return [
    { id: "telefono", titulo: "Poné el WhatsApp del negocio, para que tus clientes te escriban", href: "/app/negocio", hecho: !!e.telefono },
    agenda
      ? { id: "agenda", titulo: "Agregá tus servicios y tu horario para recibir reservas", href: "/app/agenda/ajustes", hecho: e.servicios > 0 && e.horarios > 0 }
      : { id: "catalogo", titulo: "Armá tu catálogo para recibir pedidos por el link o el QR", href: "/app/catalogo", hecho: e.articulos > 0 },
    { id: "caja", titulo: "Anotá tu primera venta o gasto en la caja", href: "/app/caja", hecho: e.movimientos > 0 },
    { id: "inventario", titulo: "Subí la factura de un proveedor para empezar el inventario", href: "/app/inventario", hecho: e.productos > 0 },
    { id: "equipo", titulo: "Invitá a quien te ayuda en el negocio", href: "/app/negocio", hecho: e.equipo > 1 },
  ];
}

export function resumenHoy(e: { ventas: number; gastos: number; pedidosEnCurso: number; citasHoy: number; citasCumplidas: number }) {
  return [
    { nombre: "Ventas de hoy", valor: colones(e.ventas) },
    { nombre: "Gastos de hoy", valor: colones(e.gastos) },
    { nombre: "Pedidos en curso", valor: String(e.pedidosEnCurso) },
    { nombre: "Citas de hoy", valor: e.citasHoy ? `${e.citasCumplidas} de ${e.citasHoy}` : "0" },
  ];
}

export const manana = (hoy: string) => sumarDias(hoy, 1);

/** Revisión liviana de un archivo de respaldo antes de mandarlo a la base de datos. */
export function revisarRespaldo(texto: string): { ok: true; datos: Record<string, unknown>; resumen: string } | { ok: false; error: string } {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, error: "Ese archivo no es un respaldo de Deep." };
  }
  const d = datos as { formato?: unknown; version?: unknown; creado?: unknown; negocio?: { nombre?: unknown }; tablas?: Record<string, unknown> };
  if (d?.formato !== "deep-respaldo" || d.version !== 1 || typeof d.tablas !== "object" || !d.tablas) return { ok: false, error: "Ese archivo no es un respaldo de Deep." };
  const filas = Object.values(d.tablas).reduce<number>((s, t) => s + (Array.isArray(t) ? t.length : 0), 0);
  const cuando = typeof d.creado === "string" ? new Date(d.creado).toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "long", timeStyle: "short" }) : "fecha desconocida";
  return { ok: true, datos: d as Record<string, unknown>, resumen: `${String(d.negocio?.nombre ?? "Negocio")} · ${cuando} · ${filas} registros` };
}
