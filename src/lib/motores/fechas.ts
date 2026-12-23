// Fechas como texto (YYYY-MM-DD) y horas como texto (HH:MM), siempre locales.
// Los motores nunca leen el reloj: la fecha de hoy se les pasa, así se pueden probar.

const partes = (f: string) => f.split("-").map(Number) as [number, number, number];
const dos = (n: number) => String(n).padStart(2, "0");

export type Momento = { fecha: string; hora: string };

export function momento(d: Date): Momento {
  return {
    fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`,
    hora: `${dos(d.getHours())}:${dos(d.getMinutes())}`,
  };
}

export function sumarDias(fecha: string, dias: number) {
  const [a, m, d] = partes(fecha);
  return momento(new Date(a, m - 1, d + dias)).fecha;
}

/** Días de `desde` a `hasta`. UTC para que un cambio de horario no reste un día. */
export function diasEntre(desde: string, hasta: string) {
  const [a, m, d] = partes(desde);
  const [a2, m2, d2] = partes(hasta);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a, m - 1, d)) / 86400000);
}

/** 0 = domingo. */
export function diaSemana(fecha: string) {
  const [a, m, d] = partes(fecha);
  return new Date(a, m - 1, d).getDay();
}

export const aMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
export const aHora = (min: number) => `${dos(Math.floor(min / 60))}:${dos(min % 60)}`;

export function hora12(hora: string) {
  const h = Number(hora.slice(0, 2));
  return `${h % 12 || 12}:${hora.slice(3, 5)} ${h < 12 ? "a. m." : "p. m."}`;
}

export function fechaLarga(fecha: string) {
  const [a, m, d] = partes(fecha);
  return new Date(a, m - 1, d).toLocaleDateString("es-CR", { weekday: "long", day: "numeric", month: "long" });
}

export const colones = (n: number) => `₡${Math.round(n).toLocaleString("es-CR")}`;
