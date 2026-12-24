// Avisos de la pasarela de pago con tarjeta.
//
// Todavía no está elegida la pasarela (ONVO Pay o Tilopay, ver el plan). Este archivo es el
// único que cambia al conectarla: `traducirAviso` convierte su aviso al formato de Deep y
// `firmaValida` verifica su firma. Mientras tanto acepta el formato propio de Deep, firmado con
// HMAC-SHA256 del cuerpo en el encabezado `x-deep-firma` y la clave PAGOS_WEBHOOK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";

export type AvisoPago = { evento: string; negocio: string; monto: number; referencia: string; aprobado: boolean };

export function firmaValida(cuerpo: string, firma: string | null, secreto: string | undefined) {
  if (!secreto || !firma) return false;
  const esperada = Buffer.from(createHmac("sha256", secreto).update(cuerpo, "utf8").digest("hex"));
  const recibida = Buffer.from(firma.replace(/^sha256=/, ""));
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function traducirAviso(datos: unknown): AvisoPago | null {
  const d = datos as { id?: unknown; tipo?: unknown; referencia_negocio?: unknown; monto?: unknown; transaccion?: unknown };
  if (typeof d?.id !== "string" || !d.id || typeof d.referencia_negocio !== "string" || !UUID.test(d.referencia_negocio)) return null;
  if (d.tipo !== "pago.aprobado" && d.tipo !== "pago.rechazado") return null;
  const monto = Number(d.monto);
  if (!Number.isFinite(monto) || monto <= 0) return null;
  return { evento: d.id, negocio: d.referencia_negocio, monto, referencia: String(d.transaccion ?? d.id).slice(0, 80), aprobado: d.tipo === "pago.aprobado" };
}

/** Enlace de pago con tarjeta de la pasarela, con el negocio como referencia. */
export function enlaceTarjeta(negocio: string, env: Record<string, string | undefined> = process.env) {
  const base = env.PAGOS_ENLACE_TARJETA;
  if (!base) return null;
  const u = new URL(base);
  u.searchParams.set("referencia", negocio);
  return u.toString();
}
