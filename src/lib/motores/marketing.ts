// Marketing: a quién escribirle, qué decirle y si funcionó.
import { darCupon, ficha, type Cliente, type Segmento } from "./clientes.ts";
import { diasEntre, fechaLarga } from "./fechas.ts";

export type Publico = Segmento | "todos";
export type Envio = { clienteId: string; mensaje: string; enviado?: string };
export type Campana = {
  id: string;
  nombre: string;
  publico: Publico;
  creada: string;
  envios: Envio[];
};

export type Publicacion = { id: string; fecha: string; red: "Instagram" | "Facebook" | "TikTok"; texto: string; hecha: boolean };

export const VARIABLES = ["nombre", "negocio", "cupon", "descuento", "vence"] as const;

/** Solo personas que dieron permiso para recibir promociones. */
export const audiencia = (clientes: Cliente[], publico: Publico, hoy: string) =>
  clientes.filter((c) => c.acepta && (publico === "todos" || ficha(c, hoy).segmento === publico));

/** Variables escritas en el texto que Deep no conoce, para avisar antes de enviar. */
export const variablesMalas = (texto: string) =>
  [...texto.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).filter((v) => !(VARIABLES as readonly string[]).includes(v));

export const rellenar = (texto: string, valores: Partial<Record<(typeof VARIABLES)[number], string>>) =>
  texto.replace(/\{(\w+)\}/g, (todo, k) => valores[k as keyof typeof valores] ?? todo);

/** Escribe un mensaje por persona y, si hay descuento, le crea su cupón. */
export function prepararCampana(
  clientes: Cliente[],
  datos: { id: string; nombre: string; publico: Publico; texto: string; descuento?: number; dias?: number },
  negocio: string,
  hoy: string,
): { campana: Campana; clientes: Cliente[] } {
  if (!datos.nombre.trim() || !datos.texto.trim()) throw new Error("Escribí un nombre y un mensaje.");
  const malas = variablesMalas(datos.texto);
  if (malas.length) throw new Error(`No conocemos {${malas[0]}}. Podés usar ${VARIABLES.map((v) => `{${v}}`).join(", ")}.`);
  if (/\{(cupon|descuento|vence)\}/.test(datos.texto) && !datos.descuento)
    throw new Error("El mensaje menciona un cupón: poné el porcentaje de descuento.");
  const destino = audiencia(clientes, datos.publico, hoy);
  if (!destino.length) throw new Error("No hay clientes con permiso en ese grupo.");

  const cambiados = new Map<string, Cliente>();
  const envios = destino.map((c) => {
    const valores: Parameters<typeof rellenar>[1] = { nombre: c.nombre.split(" ")[0], negocio };
    if (datos.descuento) {
      const { cliente, cupon } = darCupon(c, { motivo: datos.nombre.trim(), descuento: datos.descuento, dias: datos.dias ?? 15 }, hoy);
      cambiados.set(c.id, cliente);
      Object.assign(valores, { cupon: cupon.codigo, descuento: `${cupon.descuento}%`, vence: fechaLarga(cupon.vence) });
    }
    return { clienteId: c.id, mensaje: rellenar(datos.texto, valores) };
  });
  return {
    campana: { id: datos.id, nombre: datos.nombre.trim(), publico: datos.publico, creada: hoy, envios },
    clientes: clientes.map((c) => cambiados.get(c.id) ?? c),
  };
}

export const marcarEnviado = (c: Campana, clienteId: string, hoy: string): Campana => ({
  ...c,
  envios: c.envios.map((e) => (e.clienteId === clienteId && !e.enviado ? { ...e, enviado: hoy } : e)),
});

/** Cuántos volvieron en los 30 días siguientes al mensaje y cuánto compraron. */
export function resultados(campana: Campana, clientes: Cliente[]) {
  let volvieron = 0;
  let ventas = 0;
  const enviados = campana.envios.filter((e) => e.enviado);
  for (const e of enviados) {
    const nuevas = (clientes.find((c) => c.id === e.clienteId)?.visitas ?? []).filter((v) => {
      const d = diasEntre(e.enviado!, v.fecha);
      return d >= 1 && d <= 30;
    });
    if (nuevas.length) volvieron++;
    ventas += nuevas.reduce((s, v) => s + v.monto, 0);
  }
  return { enviados: enviados.length, volvieron, ventas };
}

/** Quienes vinieron en los últimos 3 días y nunca se les ha pedido una reseña. */
export const porPedirResena = (clientes: Cliente[], hoy: string) =>
  clientes.filter((c) => {
    const d = ficha(c, hoy).diasSinVenir;
    return c.acepta && !c.resenaPedida && d != null && d >= 0 && d <= 3;
  });
