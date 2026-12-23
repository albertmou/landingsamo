// El negocio completo: conecta los motores. Cuando pasa algo (llega un pedido,
// se atiende una cita), aquí se decide qué más se actualiza.
import type { Entry } from "@/app/demos/caja/insights";
import type { Product } from "@/app/demos/inventario/inventory";
import { cambiarEstado, delDia, porRecordar, type Cita, type Horario, type Servicio } from "./citas.ts";
import { cumpleaneros, darCupon, ficha, quitarVisita, registrarVisita, usarCupon, type Cliente } from "./clientes.ts";
import { mover, ordenesDeCompra, porAcabarse, type Minimos } from "./compras.ts";
import { colones, fechaLarga, hora12, type Momento } from "./fechas.ts";
import { type Campana, type Publicacion } from "./marketing.ts";
import { consumo, siguienteEstado, type Pedido, type Recetas } from "./pedidos.ts";

export type Suceso = { id: string; cuando: Momento; titulo: string; pasos: string[] };

export type Negocio = {
  nombre: string;
  caja: Entry[];
  productos: Product[];
  minimos: Minimos;
  recetas: Recetas;
  pedidos: Pedido[];
  servicios: Servicio[];
  horario: Horario;
  citas: Cita[];
  clientes: Cliente[];
  campanas: Campana[];
  publicaciones: Publicacion[];
  sucesos: Suceso[];
};

const anotar = (n: Negocio, s: Suceso): Suceso[] => [s, ...n.sucesos].slice(0, 30);

export function recibirPedido(n: Negocio, p: Pedido): Negocio {
  if (n.pedidos.some((x) => x.id === p.id)) return n; // el mismo pedido no entra dos veces
  const ref = `pedido-${p.id}`;
  const gasto = consumo(p, n.recetas);
  const productos = mover(n.productos, gasto, -1);
  const tocados = productos.filter((x) => gasto[x.key]);
  const nuevosBajos = porAcabarse(productos, n.minimos).filter(
    (x) => !porAcabarse(n.productos, n.minimos).some((y) => y.key === x.key),
  );
  const pasos = [`Venta de ${colones(p.total)} anotada en la caja`];
  if (tocados.length) pasos.push(`${tocados.length} ${tocados.length === 1 ? "producto descontado" : "productos descontados"} del inventario`);
  if (p.telefono) pasos.push(`Visita y sello para ${p.nombre}`);
  for (const b of nuevosBajos) pasos.push(`Aviso: queda poco de ${b.nombre}`);
  return {
    ...n,
    pedidos: [p, ...n.pedidos],
    caja: [{ id: ref, type: "venta", concept: `Pedido de ${p.nombre}`, amount: p.total, date: p.fecha }, ...n.caja],
    productos,
    clientes: p.telefono
      ? registrarVisita(n.clientes, p, { ref, fecha: p.fecha, monto: p.total, detalle: p.lineas.map((l) => `${l.cantidad} ${l.nombre}`).join(", ") })
      : n.clientes,
    sucesos: anotar(n, { id: ref, cuando: { fecha: p.fecha, hora: p.hora }, titulo: `Pedido de ${p.nombre}`, pasos }),
  };
}

export function avanzarPedido(n: Negocio, id: string): Negocio {
  return { ...n, pedidos: n.pedidos.map((p) => (p.id === id ? { ...p, estado: siguienteEstado(p) ?? p.estado } : p)) };
}

/** Deshace todo lo que hizo el pedido: venta, inventario y visita. */
export function cancelarPedido(n: Negocio, id: string, ahora: Momento): Negocio {
  const p = n.pedidos.find((x) => x.id === id);
  if (!p || p.estado === "cancelado" || p.estado === "entregado") return n;
  const ref = `pedido-${id}`;
  return {
    ...n,
    pedidos: n.pedidos.map((x) => (x === p ? { ...x, estado: "cancelado" as const } : x)),
    caja: n.caja.filter((e) => e.id !== ref),
    productos: mover(n.productos, consumo(p, n.recetas), 1),
    clientes: quitarVisita(n.clientes, ref),
    sucesos: anotar(n, {
      id: `${ref}-cancelado`,
      cuando: ahora,
      titulo: `Pedido de ${p.nombre} cancelado`,
      pasos: ["Se quitó la venta de la caja", "Los productos volvieron al inventario"],
    }),
  };
}

export function atenderCita(n: Negocio, id: string, ahora: Momento): Negocio {
  const citas = cambiarEstado(n.citas, id, "cumplida");
  const c = citas.find((x) => x.id === id);
  if (!c) return n;
  const ref = `cita-${id}`;
  const servicio = n.servicios.find((s) => s.id === c.servicioId)?.nombre ?? "Servicio";
  return {
    ...n,
    citas,
    caja: [{ id: ref, type: "venta", concept: `${servicio} de ${c.nombre}`, amount: c.precio, date: ahora.fecha }, ...n.caja],
    clientes: registrarVisita(n.clientes, c, { ref, fecha: ahora.fecha, monto: c.precio, detalle: servicio }),
    sucesos: anotar(n, {
      id: ref,
      cuando: ahora,
      titulo: `Cita de ${c.nombre} atendida`,
      pasos: [`Venta de ${colones(c.precio)} anotada en la caja`, `Visita y sello para ${c.nombre}`],
    }),
  };
}

/** Venta en el mostrador a un cliente conocido, con cupón opcional. */
export function venderA(
  n: Negocio,
  clienteId: string,
  venta: { id: string; monto: number; detalle: string; codigo?: string },
  ahora: Momento,
): Negocio {
  const cliente = n.clientes.find((c) => c.id === clienteId);
  if (!cliente) throw new Error("No encontramos a ese cliente.");
  if (!(venta.monto > 0)) throw new Error("Escribí el monto de la venta.");
  let actual = cliente;
  let monto = venta.monto;
  const pasos: string[] = [];
  if (venta.codigo?.trim()) {
    actual = usarCupon(cliente, venta.codigo, ahora.fecha);
    const cupon = actual.cupones.find((k) => k.codigo === venta.codigo!.trim().toUpperCase())!;
    monto = Math.round(venta.monto * (1 - cupon.descuento / 100));
    pasos.push(`Cupón ${cupon.codigo}: ${cupon.descuento}% menos`);
  }
  const ref = `venta-${venta.id}`;
  const detalle = venta.detalle.trim() || "Compra en el local";
  return {
    ...n,
    caja: [{ id: ref, type: "venta", concept: `${detalle} (${cliente.nombre})`, amount: monto, date: ahora.fecha }, ...n.caja],
    clientes: registrarVisita(n.clientes.map((c) => (c === cliente ? actual : c)), cliente, { ref, fecha: ahora.fecha, monto, detalle }),
    sucesos: anotar(n, {
      id: ref,
      cuando: ahora,
      titulo: `Compra de ${cliente.nombre}`,
      pasos: [...pasos, `Venta de ${colones(monto)} anotada en la caja`, "Visita y sello sumados"],
    }),
  };
}

export type Tarea = {
  id: string;
  tipo: "compra" | "cita" | "cliente" | "cumple" | "publicacion";
  titulo: string;
  detalle: string;
  mensaje?: string; // listo para enviar por WhatsApp
  ref: string; // proveedor, cita, cliente o publicación
};

export const VOLVER = { motivo: "Volvé", descuento: 10, dias: 15 };
export const CUMPLE = { motivo: "Cumpleaños", descuento: 15, dias: 15 };

/** Lo que conviene hacer hoy, con el mensaje ya escrito. */
export function tareasDelDia(n: Negocio, hoy: string): Tarea[] {
  const tareas: Tarea[] = [];
  for (const o of ordenesDeCompra(n.productos, n.minimos, n.nombre))
    tareas.push({
      id: `compra-${o.proveedor}`, tipo: "compra", ref: o.proveedor, mensaje: o.mensaje,
      titulo: `Pedirle a ${o.proveedor}`,
      detalle: o.lineas.map((l) => `${l.pedir} de ${l.nombre}`).join(", "),
    });
  for (const c of porRecordar(n.citas, hoy))
    tareas.push({
      id: `cita-${c.id}`, tipo: "cita", ref: c.id,
      titulo: `Recordarle la cita a ${c.nombre}`,
      detalle: `Mañana a las ${hora12(c.hora)}`,
      mensaje: `Hola ${c.nombre.split(" ")[0]}, te recordamos tu cita en ${n.nombre} mañana ${fechaLarga(c.fecha)} a las ${hora12(c.hora)} ¿Nos confirmás que venís?`,
    });
  const conCupon = (c: Cliente, regla: typeof VOLVER) => darCupon(c, regla, hoy).cupon;
  const yaTiene = (c: Cliente, motivo: string) => c.cupones.some((k) => k.motivo === motivo && k.vence >= hoy);
  for (const { cliente: c, fecha } of cumpleaneros(n.clientes.filter((x) => x.acepta), hoy)) {
    if (yaTiene(c, CUMPLE.motivo)) continue;
    const k = conCupon(c, CUMPLE);
    tareas.push({
      id: `cumple-${c.id}`, tipo: "cumple", ref: c.id,
      titulo: `${c.nombre} cumple años`,
      detalle: fecha === hoy ? "Hoy" : fechaLarga(fecha),
      mensaje: `¡Feliz cumpleaños, ${c.nombre.split(" ")[0]}! En ${n.nombre} te regalamos ${k.descuento}% de descuento con el cupón ${k.codigo}. Vale hasta el ${fechaLarga(k.vence)}.`,
    });
  }
  for (const c of n.clientes) {
    const f = ficha(c, hoy);
    if (!c.acepta || f.segmento !== "dormido" || yaTiene(c, VOLVER.motivo)) continue;
    const k = conCupon(c, VOLVER);
    tareas.push({
      id: `cliente-${c.id}`, tipo: "cliente", ref: c.id,
      titulo: `Invitar a ${c.nombre} a volver`,
      detalle: `Lleva ${f.diasSinVenir} días sin venir`,
      mensaje: `Hola ${c.nombre.split(" ")[0]}, hace días no te vemos en ${n.nombre}. Te guardamos ${k.descuento}% de descuento con el cupón ${k.codigo}, hasta el ${fechaLarga(k.vence)}. ¡Te esperamos!`,
    });
  }
  for (const p of n.publicaciones.filter((x) => !x.hecha && x.fecha <= hoy))
    tareas.push({ id: `pub-${p.id}`, tipo: "publicacion", ref: p.id, titulo: `Publicar en ${p.red}`, detalle: p.texto });
  return tareas;
}

/** Marca una tarea como hecha: así no vuelve a salir y el cupón queda guardado. */
export function hacerTarea(n: Negocio, t: Tarea, hoy: string): Negocio {
  const guardarCupon = (regla: typeof VOLVER) => ({
    ...n,
    clientes: n.clientes.map((c) => (c.id === t.ref ? darCupon(c, regla, hoy).cliente : c)),
  });
  switch (t.tipo) {
    case "cita":
      return { ...n, citas: n.citas.map((c) => (c.id === t.ref ? { ...c, recordada: true } : c)) };
    case "cumple":
      return guardarCupon(CUMPLE);
    case "cliente":
      return guardarCupon(VOLVER);
    case "publicacion":
      return { ...n, publicaciones: n.publicaciones.map((p) => (p.id === t.ref ? { ...p, hecha: true } : p)) };
    case "compra":
      return n; // se resuelve sola cuando entra la factura del proveedor
  }
}

export function cierreDelDia(n: Negocio, hoy: string) {
  const suma = (tipo: Entry["type"]) => n.caja.filter((e) => e.date === hoy && e.type === tipo).reduce((s, e) => s + e.amount, 0);
  const ventas = suma("venta");
  const gastos = suma("gasto");
  const pedidos = n.pedidos.filter((p) => p.fecha === hoy && p.estado !== "cancelado").length;
  const citas = delDia(n.citas, hoy).filter((c) => c.estado === "cumplida").length;
  const bajos = porAcabarse(n.productos, n.minimos);
  const mensaje = [
    `Cierre de ${n.nombre}, ${fechaLarga(hoy)}`,
    `Ventas: ${colones(ventas)}`,
    `Gastos: ${colones(gastos)}`,
    `Queda: ${colones(ventas - gastos)}`,
    `Pedidos: ${pedidos}. Citas atendidas: ${citas}.`,
    bajos.length ? `Por acabarse: ${bajos.map((p) => p.nombre).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { ventas, gastos, queda: ventas - gastos, pedidos, citas, mensaje };
}
