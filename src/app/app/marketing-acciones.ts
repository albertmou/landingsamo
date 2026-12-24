"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { ahoraCR, clientesConFicha } from "@/lib/negocio/agenda";
import { destinatarios, mensajePara, revisarCampana } from "@/lib/negocio/marketing";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { procesarCola } from "@/lib/whatsapp/cola";

export type Estado = { error?: string; errores?: Partial<Record<string, string>>; ok?: boolean };

/** Manda enseguida lo que quedó en la cola, sin hacer esperar a la persona. */
export async function procesarDespues() {
  after(async () => {
    const admin = crearClienteAdmin();
    if (admin) await procesarCola(admin);
  });
}

export async function crearCampana(_: Estado, f: FormData): Promise<Estado> {
  const hoy = ahoraCR().fecha;
  const r = revisarCampana(Object.fromEntries(f), hoy);
  if (!r.ok) return { errores: r.errores };
  const { supabase, actual } = await contexto();
  if (!actual || actual.rol !== "dueno") return { error: "Solo la persona dueña crea campañas." };
  const [{ data: clientes }, { data: visitas }] = await Promise.all([
    supabase.from("clientes").select("id, nombre, telefono, cumple, acepta, sellos_usados, creado_en").eq("negocio_id", actual.id),
    supabase.from("visitas").select("cliente_id, ref, fecha, monto, detalle").eq("negocio_id", actual.id),
  ]);
  const para = destinatarios(clientesConFicha(clientes ?? [], visitas ?? [], hoy), r.datos.publico);
  if (!para.length) return { errores: { publico: "Nadie de ese grupo aceptó recibir promociones todavía." } };

  const { data: campana, error } = await supabase.from("campanas").insert({ ...r.datos, negocio_id: actual.id }).select("id").single();
  if (error) return { error: mensajeError(error) };
  const cupones = new Map<string, { codigo: string; vence: string }>();
  if (r.datos.descuento) {
    const { data, error: e } = await supabase.rpc("dar_cupones", { p_clientes: para.map((c) => c.id), p_motivo: r.datos.nombre, p_descuento: r.datos.descuento, p_dias: r.datos.dias ?? 15 });
    if (e) { await supabase.from("campanas").delete().eq("id", campana.id); return { error: mensajeError(e) }; }
    for (const k of data ?? []) cupones.set(k.cliente_id, k);
  }
  const { error: e2 } = await supabase.from("campana_envios").insert(para.map((c) => {
    const k = cupones.get(c.id);
    return { negocio_id: actual.id, campana_id: campana.id, cliente_id: c.id, cupon: k?.codigo ?? null,
      mensaje: mensajePara(c, r.datos.texto, actual.nombre, k && r.datos.descuento ? { ...k, descuento: r.datos.descuento } : undefined) };
  }));
  if (e2) { await supabase.from("campanas").delete().eq("id", campana.id); return { error: mensajeError(e2) }; }
  revalidatePath("/app/marketing");
  redirect(`/app/marketing/${campana.id}`);
}

export async function enviarAutomatica(f: FormData) {
  const { supabase } = await contexto();
  const { error } = await supabase.rpc("encolar_campana", { p_campana: String(f.get("id")) });
  if (!error) await procesarDespues();
  revalidatePath(`/app/marketing/${f.get("id")}`);
}

export async function marcarEnviado(id: string) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("campana_envios").update({ enviado_en: ahoraCR().fecha }).eq("negocio_id", actual.id).eq("id", id).is("enviado_en", null);
  revalidatePath("/app/marketing", "layout");
}

export async function borrarCampana(f: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("campanas").delete().eq("negocio_id", actual.id).eq("id", String(f.get("id")));
  revalidatePath("/app/marketing");
  redirect("/app/marketing");
}

export async function guardarAvisos(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, actual } = await contexto();
  if (!actual || actual.rol !== "dueno") return { error: "Solo la persona dueña cambia los avisos." };
  const avisos = { recordatorios: f.get("recordatorios") === "si", pedidos: f.get("pedidos") === "si" };
  if ((avisos.pedidos || avisos.recordatorios) && !actual.telefono)
    return { error: "Primero poné el WhatsApp del negocio arriba: ahí te llegan los avisos y ahí te escriben tus clientes para cambiar una cita." };
  const { error } = await supabase.from("negocios").update({ avisos }).eq("id", actual.id);
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}
