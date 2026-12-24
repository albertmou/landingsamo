import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hora12, sumarDias } from "@/lib/motores/fechas";
import { ahoraCR } from "@/lib/negocio/agenda";
import type { Database } from "@/lib/supabase/tipos";
import { configWhatsapp, enviarPlantilla } from "./whatsapp";

type Admin = SupabaseClient<Database>;
const MAX_INTENTOS = 3;

/** Manda lo que está en la cola y ya toca. Sin WhatsApp configurado, no hace nada. */
export async function procesarCola(admin: Admin, limite = 50) {
  const config = configWhatsapp();
  if (!config) return { enviados: 0, fallidos: 0, sinConfigurar: true };
  const { data: lista } = await admin.from("mensajes").select("id, telefono, plantilla, parametros, texto, intentos")
    .eq("estado", "pendiente").lte("enviar_en", new Date().toISOString()).lt("intentos", MAX_INTENTOS).order("enviar_en").limit(limite);
  let enviados = 0, fallidos = 0;
  for (const m of lista ?? []) {
    const r = await enviarPlantilla(m, config);
    if (r.ok) {
      enviados++;
      await admin.from("mensajes").update({ estado: "enviado", proveedor_id: r.id, enviado_en: new Date().toISOString(), intentos: m.intentos + 1, error: null }).eq("id", m.id);
    } else {
      fallidos++;
      const otraVez = r.reintentar && m.intentos + 1 < MAX_INTENTOS;
      await admin.from("mensajes").update({
        estado: otraVez ? "pendiente" : "fallido", error: r.error.slice(0, 500), intentos: m.intentos + 1,
        // Reintento en 15 minutos, 1 hora…
        enviar_en: new Date(Date.now() + (m.intentos + 1) ** 2 * 15 * 60_000).toISOString(),
      }).eq("id", m.id);
    }
  }
  return { enviados, fallidos, sinConfigurar: false };
}

/** Pone en la cola los recordatorios de las citas de mañana de los negocios que los activaron. */
export async function encolarRecordatorios(admin: Admin) {
  if (!configWhatsapp()) return 0;
  const hoy = ahoraCR().fecha;
  const manana = sumarDias(hoy, 1);
  const { data: negocios } = await admin.from("negocios").select("id, nombre, telefono").in("estado", ["piloto", "activa", "atrasada"]).eq("avisos->>recordatorios", "true");
  let total = 0;
  for (const n of negocios ?? []) {
    const { data: citas } = await admin.from("citas").select("id, nombre, telefono, fecha, hora, servicios (nombre)")
      .eq("negocio_id", n.id).eq("fecha", manana).eq("recordada", false).in("estado", ["pendiente", "confirmada"]);
    const filas = (citas ?? []).map((c) => {
      const servicio = (c.servicios as { nombre: string } | null)?.nombre ?? "tu cita";
      return {
        negocio_id: n.id, tipo: "recordatorio", ref: `${c.id}@${c.fecha}`, telefono: c.telefono, plantilla: "recordatorio_cita",
        // Sale del número de Deep: para cambiarla, el cliente le escribe al WhatsApp del negocio.
        parametros: [c.nombre.split(" ")[0], servicio, n.nombre, "mañana", hora12(c.hora.slice(0, 5)), n.telefono ? `${n.telefono.slice(0, 4)}-${n.telefono.slice(4)}` : "el negocio"],
        texto: `Hola ${c.nombre.split(" ")[0]}, te recordamos tu cita de ${servicio} en ${n.nombre} mañana a las ${hora12(c.hora.slice(0, 5))} Para confirmarla o cambiarla, escribile al negocio${n.telefono ? ` al ${n.telefono.slice(0, 4)}-${n.telefono.slice(4)}` : ""}.`,
      };
    });
    if (filas.length) {
      const { count } = await admin.from("mensajes").upsert(filas, { onConflict: "negocio_id,tipo,ref", ignoreDuplicates: true, count: "exact" });
      total += count ?? 0;
    }
  }
  return total;
}
