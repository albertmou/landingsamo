"use server";

import { revalidatePath } from "next/cache";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";

export type Estado = { ok?: string; error?: string };

export async function elegirPlan(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { error } = await supabase.rpc("elegir_plan", { p_negocio: actual.id, p_plan: String(f.get("plan")) });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app", "layout");
  return { ok: "Plan cambiado." };
}

export async function reportarPago(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { error } = await supabase.rpc("reportar_pago", { p_negocio: actual.id, p_referencia: String(f.get("referencia") ?? "") });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app/membresia");
  return { ok: "¡Gracias! Deep confirma el pago en menos de un día hábil y te avisamos por WhatsApp." };
}

export async function cancelarMembresia() {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.rpc("cancelar_membresia", { p_negocio: actual.id });
  revalidatePath("/app", "layout");
}
