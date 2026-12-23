// Citas y reservas: espacios libres, reservas sin choques y recordatorios.
import { aHora, aMinutos, diaSemana, sumarDias, type Momento } from "./fechas.ts";

export type Servicio = { id: string; nombre: string; minutos: number; precio: number };
export type EstadoCita = "pendiente" | "confirmada" | "cumplida" | "ausente" | "cancelada";

export type Cita = {
  id: string;
  nombre: string;
  telefono: string;
  servicioId: string;
  fecha: string;
  hora: string;
  minutos: number; // copia del servicio: si cambia después, la agenda vieja no se mueve
  precio: number;
  estado: EstadoCita;
  recordada?: boolean;
  acepta?: true; // pidió recibir promociones al reservar
};

/** Por día de la semana (0 = domingo): tramos abiertos. Vacío = cerrado. */
export type Horario = Record<number, [string, string][]>;

const PASO = 30;
const ocupa = (c: Cita) => c.estado !== "cancelada" && c.estado !== "ausente";

export function espaciosLibres(
  citas: Cita[],
  horario: Horario,
  minutos: number,
  fecha: string,
  ahora: Momento,
  excepto?: string,
): string[] {
  if (fecha < ahora.fecha) return [];
  const tomadas = citas
    .filter((c) => c.fecha === fecha && c.id !== excepto && ocupa(c))
    .map((c) => [aMinutos(c.hora), aMinutos(c.hora) + c.minutos]);
  const libres: string[] = [];
  for (const [abre, cierra] of horario[diaSemana(fecha)] ?? []) {
    for (let i = aMinutos(abre); i + minutos <= aMinutos(cierra); i += PASO) {
      if (fecha === ahora.fecha && i <= aMinutos(ahora.hora)) continue;
      if (tomadas.every(([a, b]) => i + minutos <= a || i >= b)) libres.push(aHora(i));
    }
  }
  return libres;
}

export function reservar(
  citas: Cita[],
  horario: Horario,
  servicio: Servicio,
  datos: { id: string; nombre: string; telefono: string; fecha: string; hora: string; acepta?: true },
  ahora: Momento,
): Cita[] {
  if (!datos.nombre.trim()) throw new Error("Falta el nombre.");
  if (!espaciosLibres(citas, horario, servicio.minutos, datos.fecha, ahora).includes(datos.hora))
    throw new Error("Ese espacio ya no está libre. Elegí otra hora.");
  return [
    ...citas,
    { ...datos, nombre: datos.nombre.trim(), servicioId: servicio.id, minutos: servicio.minutos, precio: servicio.precio, estado: "pendiente" },
  ];
}

export function reprogramar(citas: Cita[], horario: Horario, id: string, fecha: string, hora: string, ahora: Momento) {
  const cita = citas.find((c) => c.id === id);
  if (!cita) throw new Error("No encontramos esa cita.");
  if (cita.estado !== "pendiente" && cita.estado !== "confirmada") throw new Error("Esa cita ya está cerrada.");
  if (!espaciosLibres(citas, horario, cita.minutos, fecha, ahora, id).includes(hora))
    throw new Error("Ese espacio ya no está libre. Elegí otra hora.");
  // Cambió la fecha: hay que volver a recordarla y confirmarla.
  return citas.map((c) => (c === cita ? { ...c, fecha, hora, estado: "pendiente" as const, recordada: false } : c));
}

const PASOS: Record<EstadoCita, EstadoCita[]> = {
  pendiente: ["confirmada", "cumplida", "ausente", "cancelada"],
  confirmada: ["cumplida", "ausente", "cancelada"],
  cumplida: [],
  ausente: [],
  cancelada: [],
};

export function cambiarEstado(citas: Cita[], id: string, estado: EstadoCita): Cita[] {
  return citas.map((c) => {
    if (c.id !== id) return c;
    if (!PASOS[c.estado].includes(estado)) throw new Error(`Una cita ${c.estado} no puede pasar a ${estado}.`);
    return { ...c, estado };
  });
}

/** Citas de mañana a las que todavía no se les ha recordado. */
export const porRecordar = (citas: Cita[], hoy: string) =>
  citas
    .filter((c) => c.fecha === sumarDias(hoy, 1) && !c.recordada && (c.estado === "pendiente" || c.estado === "confirmada"))
    .sort((a, b) => a.hora.localeCompare(b.hora));

export const delDia = (citas: Cita[], fecha: string) =>
  citas.filter((c) => c.fecha === fecha).sort((a, b) => a.hora.localeCompare(b.hora));
