// WhatsApp Cloud API (Meta): envío con plantillas aprobadas y lectura de los avisos de estado.
import { createHmac, timingSafeEqual } from "node:crypto";

export type Mensaje = { id: string; telefono: string; plantilla: string; parametros: unknown; texto: string };
export type Config = { token: string; numeroId: string; idioma: string; base: string };

export function configWhatsapp(env: Record<string, string | undefined> = process.env): Config | null {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return null;
  return {
    token: env.WHATSAPP_TOKEN,
    numeroId: env.WHATSAPP_PHONE_NUMBER_ID,
    idioma: env.WHATSAPP_IDIOMA ?? "es",
    base: (env.WHATSAPP_API_URL ?? "https://graph.facebook.com/v21.0").replace(/\/$/, ""),
  };
}

/** El cuerpo que espera Meta para una plantilla con sus parámetros en orden ({{1}}, {{2}}…). */
export function cuerpoPlantilla(m: Mensaje, idioma: string) {
  const parametros = (Array.isArray(m.parametros) ? m.parametros : []).map((p) => ({ type: "text", text: String(p).slice(0, 1000) }));
  return {
    messaging_product: "whatsapp",
    to: `506${m.telefono}`,
    type: "template",
    template: { name: m.plantilla, language: { code: idioma }, components: parametros.length ? [{ type: "body", parameters: parametros }] : [] },
  };
}

export async function enviarPlantilla(m: Mensaje, c: Config, f: typeof fetch = fetch): Promise<{ ok: true; id: string } | { ok: false; error: string; reintentar: boolean }> {
  try {
    const r = await f(`${c.base}/${c.numeroId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json" },
      body: JSON.stringify(cuerpoPlantilla(m, c.idioma)),
    });
    const datos = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string; code?: number } };
    if (r.ok && datos.messages?.[0]?.id) return { ok: true, id: datos.messages[0].id };
    // 4xx (número inválido, plantilla rechazada) no se arregla reintentando; 429 y 5xx sí.
    return { ok: false, error: datos.error?.message ?? `HTTP ${r.status}`, reintentar: r.status === 429 || r.status >= 500 };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Sin conexión", reintentar: true };
  }
}

/** Meta firma cada aviso con HMAC-SHA256 del cuerpo y el secreto de la app. */
export function firmaValida(cuerpo: string, firma: string | null, secreto: string | undefined) {
  if (!secreto || !firma?.startsWith("sha256=")) return false;
  const esperada = Buffer.from(createHmac("sha256", secreto).update(cuerpo, "utf8").digest("hex"));
  const recibida = Buffer.from(firma.slice(7));
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}

const ESTADOS: Record<string, "enviado" | "entregado" | "leido" | "fallido"> = { sent: "enviado", delivered: "entregado", read: "leido", failed: "fallido" };
const ORDEN = ["pendiente", "enviado", "entregado", "leido"];
/** Un aviso viejo que llega tarde no debe hacer retroceder el estado (leído → entregado). */
export const avanza = (actual: string, nuevo: string) => nuevo === "fallido" ? actual !== "leido" : ORDEN.indexOf(nuevo) > ORDEN.indexOf(actual);

export function estadosDelAviso(cuerpo: unknown): { id: string; estado: "enviado" | "entregado" | "leido" | "fallido"; error?: string }[] {
  const b = cuerpo as { entry?: { changes?: { value?: { statuses?: { id: string; status: string; errors?: { title?: string; message?: string }[] }[] } }[] }[] };
  return (b?.entry ?? []).flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.statuses ?? [])
    .filter((s) => s.id && ESTADOS[s.status])
    .map((s) => ({ id: s.id, estado: ESTADOS[s.status], ...(s.errors?.[0] ? { error: s.errors[0].message ?? s.errors[0].title } : {}) }));
}
