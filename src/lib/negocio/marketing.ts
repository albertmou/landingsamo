// Campañas del negocio real, con los motores de marketing de las demos.
import { rellenar, variablesMalas, VARIABLES } from "../motores/marketing.ts";
import type { Cliente, Ficha, Segmento } from "../motores/clientes.ts";
import { diasEntre, fechaLarga } from "../motores/fechas.ts";

export type Publico = Segmento | "todos";
export const PUBLICOS: Record<Publico, string> = {
  todos: "Todos los que aceptan promociones",
  frecuente: "Frecuentes",
  alejandose: "Vienen menos",
  dormido: "Dejaron de venir",
  nuevo: "Nuevos",
};
export { VARIABLES };

export type DatosCampana = { nombre: string; publico: Publico; texto: string; descuento: number | null; dias: number | null; enviar_en: string };

export function revisarCampana(e: Record<string, unknown>, hoy: string):
  | { ok: true; datos: DatosCampana } | { ok: false; errores: Partial<Record<string, string>> } {
  const nombre = String(e.nombre ?? "").trim().replace(/\s+/g, " ");
  const publico = String(e.publico ?? "todos") as Publico;
  const texto = String(e.texto ?? "").trim();
  const descuento = String(e.descuento ?? "").trim() === "" ? null : Number(e.descuento);
  const dias = String(e.dias ?? "").trim() === "" ? null : Number(e.dias);
  const enviar_en = String(e.enviar_en ?? "") || hoy;
  const errores: Partial<Record<string, string>> = {};
  if (!nombre) errores.nombre = "Poné un nombre para reconocerla, por ejemplo «Vuelta a clases».";
  else if (nombre.length > 80) errores.nombre = "Usá menos de 80 letras.";
  if (!(publico in PUBLICOS)) errores.publico = "Elegí a quién va.";
  if (!texto) errores.texto = "Escribí el mensaje.";
  else if (texto.length > 700) errores.texto = "El mensaje puede tener hasta 700 letras.";
  else {
    const malas = variablesMalas(texto);
    if (malas.length) errores.texto = `No conocemos {${malas[0]}}. Podés usar ${VARIABLES.map((v) => `{${v}}`).join(", ")}.`;
    else if (/\{(cupon|descuento|vence)\}/.test(texto) && !descuento) errores.descuento = "El mensaje menciona un cupón: poné el porcentaje de descuento.";
  }
  if (descuento != null && !(Number.isInteger(descuento) && descuento >= 1 && descuento <= 100)) errores.descuento = "El descuento va de 1 a 100%.";
  if (dias != null && !(Number.isInteger(dias) && dias >= 1 && dias <= 365)) errores.dias = "La vigencia va de 1 a 365 días.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(enviar_en) || enviar_en < hoy) errores.enviar_en = "Elegí hoy o un día después.";
  if (Object.keys(errores).length) return { ok: false, errores };
  return { ok: true, datos: { nombre, publico, texto, descuento, dias: descuento ? (dias ?? 15) : null, enviar_en } };
}

type ConFicha = Cliente & { ficha: Ficha };
export const destinatarios = (clientes: ConFicha[], publico: Publico) =>
  clientes.filter((c) => c.acepta && (publico === "todos" || c.ficha.segmento === publico));

export function mensajePara(c: { nombre: string }, texto: string, negocio: string, cupon?: { codigo: string; descuento: number; vence: string }) {
  return rellenar(texto, {
    nombre: c.nombre.split(" ")[0], negocio,
    ...(cupon ? { cupon: cupon.codigo, descuento: `${cupon.descuento}%`, vence: fechaLarga(cupon.vence) } : {}),
  });
}

/** Cuántos volvieron en los 30 días siguientes al mensaje y cuánto compraron. */
export function resultadosCampana(envios: { cliente_id: string; enviado_en: string | null }[], visitas: { cliente_id: string; fecha: string; monto: number | string }[]) {
  let volvieron = 0, ventas = 0;
  const enviados = envios.filter((e) => e.enviado_en);
  for (const e of enviados) {
    const nuevas = visitas.filter((v) => v.cliente_id === e.cliente_id && (() => { const d = diasEntre(e.enviado_en!, v.fecha); return d >= 1 && d <= 30; })());
    if (nuevas.length) volvieron++;
    ventas += nuevas.reduce((s, v) => s + Number(v.monto), 0);
  }
  return { enviados: enviados.length, total: envios.length, volvieron, ventas };
}

export const ESTADOS_MENSAJE: Record<string, string> = { pendiente: "En cola", enviado: "Enviado", entregado: "Entregado", leido: "Leído", fallido: "No se pudo enviar" };
export const TIPOS_MENSAJE: Record<string, string> = { recordatorio: "Recordatorio de cita", campana: "Campaña", pedido: "Aviso de pedido", cobro: "Cobro" };
