// Citas, horario y clientes del negocio real, traducidos a los motores de las demos.
import { espaciosLibres, type Cita, type Horario } from "../motores/citas.ts";
import { ficha, normalizarTelefono, type Cliente, type Ficha, type Segmento } from "../motores/clientes.ts";
import { colones, diaSemana, fechaLarga, hora12, sumarDias, type Momento } from "../motores/fechas.ts";

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const DIAS_ORDEN = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza el lunes

export type FilaHorario = { dia: number; abre: string; cierra: string };
export type Ocupado = { id?: string; fecha: string; hora: string; minutos: number };

/** Fecha y hora actuales en Costa Rica. */
export function ahoraCR(d = new Date()): Momento {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

export function horarioDesdeFilas(filas: FilaHorario[]): Horario {
  const h: Horario = {};
  for (const f of [...filas].sort((a, b) => a.abre.localeCompare(b.abre))) (h[f.dia] ??= []).push([f.abre.slice(0, 5), f.cierra.slice(0, 5)]);
  return h;
}

/** Lo ocupado, con la forma que espera el motor de espacios libres. */
const comoCitas = (ocupado: Ocupado[]): Cita[] =>
  ocupado.map((o, i) => ({ id: `o${i}`, nombre: "", telefono: "", servicioId: "", fecha: o.fecha, hora: o.hora.slice(0, 5), minutos: o.minutos, precio: 0, estado: "pendiente" }));

export const libres = (ocupado: Ocupado[], horario: Horario, minutos: number, fecha: string, ahora: Momento) =>
  espaciosLibres(comoCitas(ocupado), horario, minutos, fecha, ahora);

/** Próximos días en que el negocio abre y queda al menos un espacio para ese servicio. */
export function diasConEspacio(ocupado: Ocupado[], horario: Horario, minutos: number, ahora: Momento, cuantos = 21) {
  return Array.from({ length: cuantos }, (_, i) => sumarDias(ahora.fecha, i)).filter(
    (f) => libres(ocupado, horario, minutos, f, ahora).length > 0,
  );
}

export const etiquetaDia = (fecha: string, hoy: string) =>
  fecha === hoy ? "Hoy" : fecha === sumarDias(hoy, 1) ? "Mañana" : fechaLarga(fecha).replace(/^./, (c) => c.toUpperCase());
export const diaCorto = (fecha: string) => DIAS[diaSemana(fecha)].slice(0, 3);

/** El formulario de horario manda abre-1, cierra-1, abre2-1… y "cerrado-1" por día. */
export function horarioDesdeFormulario(f: Record<string, unknown>):
  | { ok: true; filas: FilaHorario[] }
  | { ok: false; errores: Partial<Record<string, string>> } {
  const filas: FilaHorario[] = [];
  const errores: Partial<Record<string, string>> = {};
  const hora = (v: unknown) => (/^\d{2}:\d{2}$/.test(String(v ?? "")) ? String(v) : "");
  for (const dia of DIAS_ORDEN) {
    if (f[`abierto-${dia}`] !== "si") continue;
    const tramos = [[hora(f[`abre-${dia}`]), hora(f[`cierra-${dia}`])], [hora(f[`abre2-${dia}`]), hora(f[`cierra2-${dia}`])]];
    tramos.forEach(([abre, cierra], i) => {
      if (i === 1 && !abre && !cierra) return; // segundo tramo opcional
      if (!abre || !cierra || abre >= cierra) errores[`dia-${dia}`] = `Revisá las horas del ${DIAS[dia].toLowerCase()}: la apertura va antes del cierre.`;
      else filas.push({ dia, abre, cierra });
    });
    const [a, b] = filas.filter((x) => x.dia === dia);
    if (a && b && a.abre < b.cierra && b.abre < a.cierra) errores[`dia-${dia}`] = `Los dos horarios del ${DIAS[dia].toLowerCase()} se cruzan.`;
  }
  return Object.keys(errores).length ? { ok: false, errores } : { ok: true, filas };
}

export function revisarServicio(e: { nombre?: unknown; minutos?: unknown; precio?: unknown }):
  | { ok: true; datos: { nombre: string; minutos: number; precio: number } }
  | { ok: false; errores: Partial<Record<string, string>> } {
  const nombre = String(e.nombre ?? "").trim().replace(/\s+/g, " ");
  const minutos = Number(e.minutos);
  const precio = Number(String(e.precio ?? "").replace(/\s/g, "").replace(",", "."));
  const errores: Partial<Record<string, string>> = {};
  if (!nombre) errores.nombre = "Escribí el nombre del servicio.";
  else if (nombre.length > 80) errores.nombre = "Usá menos de 80 letras.";
  if (!Number.isInteger(minutos) || minutos < 5 || minutos > 600) errores.minutos = "Elegí cuánto dura.";
  if (String(e.precio ?? "").trim() === "" || !Number.isFinite(precio) || precio < 0) errores.precio = "Escribí el precio en colones.";
  return Object.keys(errores).length ? { ok: false, errores } : { ok: true, datos: { nombre, minutos, precio } };
}

export const duracion = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`);

export function mensajeRecordatorio(c: { nombre: string; fecha: string; hora: string; servicio: string }, negocio: string, hoy: string) {
  const cuando = c.fecha === sumarDias(hoy, 1) ? "mañana" : c.fecha === hoy ? "hoy" : `el ${fechaLarga(c.fecha)}`;
  return `Hola ${c.nombre.split(" ")[0]}, te recordamos tu cita de ${c.servicio} en ${negocio} ${cuando} a las ${hora12(c.hora.slice(0, 5))} ¿Nos confirmás si venís? Si necesitás cambiarla, respondé este mensaje.`;
}

export function mensajeReserva(c: { negocio: string; servicio: string; fecha: string; hora: string; nombre: string; precio: number }) {
  return `Hola ${c.negocio}, reservé ${c.servicio} para el ${fechaLarga(c.fecha)} a las ${hora12(c.hora)} a nombre de ${c.nombre} (${colones(c.precio)}).`;
}

// Clientes ------------------------------------------------------------------------
export type FilaCliente = { id: string; nombre: string; telefono: string; cumple: string | null; acepta: boolean; sellos_usados: number; creado_en: string };
export type FilaVisita = { cliente_id: string; ref: string; fecha: string; monto: number | string; detalle: string };

export function clientesConFicha(filas: FilaCliente[], visitas: FilaVisita[], hoy: string): (Cliente & { ficha: Ficha })[] {
  const porCliente = new Map<string, FilaVisita[]>();
  for (const v of visitas) porCliente.set(v.cliente_id, [...(porCliente.get(v.cliente_id) ?? []), v]);
  return filas.map((f) => {
    const c: Cliente = {
      id: f.id,
      nombre: f.nombre,
      telefono: f.telefono,
      cumple: f.cumple ?? undefined,
      acepta: f.acepta,
      sellosUsados: f.sellos_usados,
      cupones: [],
      visitas: (porCliente.get(f.id) ?? []).map((v) => ({ ref: v.ref, fecha: v.fecha, monto: Number(v.monto), detalle: v.detalle })),
    };
    return { ...c, ficha: ficha(c, hoy) };
  });
}

export const SEGMENTOS: Record<Segmento, { grupo: string; uno: string; consejo: string }> = {
  frecuente: { grupo: "Frecuentes", uno: "Frecuente", consejo: "Vienen seguido. Cuidalos con la tarjeta de sellos." },
  nuevo: { grupo: "Nuevos", uno: "Nuevo", consejo: "Vinieron pocas veces. Un buen trato hoy los hace volver." },
  alejandose: { grupo: "Vienen menos", uno: "Viene menos", consejo: "Tardan más de lo normal. Un mensaje a tiempo los recupera." },
  dormido: { grupo: "Dejaron de venir", uno: "Dejó de venir", consejo: "Más de 30 días sin venir. Probá con una promoción." },
};

export function revisarCliente(e: { nombre?: unknown; telefono?: unknown; cumple?: unknown }):
  | { ok: true; datos: { nombre: string; telefono: string; cumple: string | null } }
  | { ok: false; errores: Partial<Record<string, string>> } {
  const nombre = String(e.nombre ?? "").trim().replace(/\s+/g, " ");
  const telefono = normalizarTelefono(String(e.telefono ?? ""));
  const cumpleRaw = String(e.cumple ?? "").trim(); // del input date: AAAA-MM-DD, solo se guarda MM-DD
  const cumple = /^\d{4}-\d{2}-\d{2}$/.test(cumpleRaw) ? cumpleRaw.slice(5) : null;
  const errores: Partial<Record<string, string>> = {};
  if (!nombre) errores.nombre = "Escribí el nombre.";
  else if (nombre.length > 80) errores.nombre = "Usá menos de 80 letras.";
  if (!telefono) errores.telefono = "Escribí un teléfono de 8 dígitos.";
  if (cumpleRaw && !cumple) errores.cumple = "Revisá la fecha.";
  return Object.keys(errores).length || !telefono ? { ok: false, errores } : { ok: true, datos: { nombre, telefono, cumple } };
}

export const ESTADOS_CITA = {
  pendiente: "Por confirmar",
  confirmada: "Confirmada",
  cumplida: "Cumplida",
  ausente: "No vino",
  cancelada: "Cancelada",
} as const;
export type EstadoCitaDB = keyof typeof ESTADOS_CITA;
