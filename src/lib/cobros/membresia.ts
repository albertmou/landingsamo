// Cómo se le explica al negocio el estado de su membresía.
import { colones, diasEntre, fechaLarga } from "../motores/fechas.ts";

export type Suscripcion = { plan_id: string; proximo_cobro: string | null; atrasada_desde: string | null; solo_lectura_desde: string | null; borrar_desde: string | null };
export type Estado = "piloto" | "activa" | "atrasada" | "solo_lectura" | "cancelada";

export function describir(estado: Estado, s: Suscripcion, precio: number, hoy: string, pilotoHasta: string | null) {
  const sumar = (f: string, d: number) => { const x = new Date(`${f}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
  switch (estado) {
    case "piloto": {
      const fin = pilotoHasta ?? s.proximo_cobro;
      const dias = fin ? diasEntre(hoy, fin) : null;
      return { tono: "bien", titulo: "Piloto gratis", texto: fin ? `Tenés todo incluido hasta el ${fechaLarga(fin)}${dias != null && dias <= 15 ? ` (faltan ${dias} días)` : ""}. Después, ${colones(precio)} al mes.` : "Tenés todo incluido." };
    }
    case "activa":
      return { tono: "bien", titulo: "Al día", texto: s.proximo_cobro ? `Próximo pago: ${colones(precio)} el ${fechaLarga(s.proximo_cobro)}.` : "Tu membresía está al día." };
    case "atrasada": {
      const limite = s.atrasada_desde ? sumar(s.atrasada_desde, 7) : hoy;
      return { tono: "alerta", titulo: "Pago pendiente", texto: `Pagá ${colones(precio)} antes del ${fechaLarga(limite)} para no pasar a solo lectura. Mientras tanto todo sigue funcionando.` };
    }
    case "solo_lectura": {
      const limite = s.solo_lectura_desde ? sumar(s.solo_lectura_desde, 30) : hoy;
      return { tono: "mal", titulo: "Solo lectura", texto: `Podés ver y exportar tus datos, pero no anotar nada nuevo. Pagá ${colones(precio)} para seguir. Si no, la membresía se cancela el ${fechaLarga(limite)}.` };
    }
    case "cancelada":
      return { tono: "mal", titulo: "Cancelada", texto: s.borrar_desde ? `Podés exportar tus datos hasta el ${fechaLarga(s.borrar_desde)}; después se borran. Si querés volver, pagá y todo sigue como estaba.` : "Tu membresía está cancelada." };
  }
}

export const ESTADO_PAGO: Record<string, string> = { reportado: "En revisión", aprobado: "Aprobado", rechazado: "Rechazado" };
export const METODO_PAGO: Record<string, string> = { sinpe: "SINPE Móvil", tarjeta: "Tarjeta", transferencia: "Transferencia" };
