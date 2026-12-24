"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearCliente } from "@/lib/supabase/server";

export type Estado = { ok?: string; error?: string };

// Todas pasan por funciones de la base de datos que exigen equipo de Deep + segundo paso.
export async function aprobarPago(f: FormData) {
  const supabase = await crearCliente();
  await supabase.rpc("soporte_aprobar_pago", { p_pago: String(f.get("id")) });
  revalidatePath("/soporte", "layout");
}

export async function rechazarPago(_: Estado, f: FormData): Promise<Estado> {
  const supabase = await crearCliente();
  const { error } = await supabase.rpc("soporte_rechazar_pago", { p_pago: String(f.get("id")), p_nota: String(f.get("nota") ?? "") });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/soporte", "layout");
  return { ok: "Rechazado." };
}

export async function extenderPiloto(_: Estado, f: FormData): Promise<Estado> {
  const supabase = await crearCliente();
  const { data, error } = await supabase.rpc("soporte_extender_piloto", { p_negocio: String(f.get("id")), p_dias: Number(f.get("dias")) });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/soporte", "layout");
  return { ok: `Piloto extendido hasta el ${data}.` };
}

export async function borrarNegocio(f: FormData) {
  const supabase = await crearCliente();
  const id = String(f.get("id"));
  // Primero se confirma que se puede (equipo de Deep, cancelado y vencido) y después se borran los archivos.
  const { data: lista } = await supabase.rpc("soporte_negocios");
  const n = (lista ?? []).find((x) => x.id === id);
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" }).format(new Date());
  if (!n || n.estado !== "cancelada" || !n.borrar_desde || n.borrar_desde > hoy) return;
  const admin = crearClienteAdmin();
  if (admin) {
    const { data: archivos } = await admin.storage.from("facturas").list(id, { limit: 1000 });
    if (archivos?.length) await admin.storage.from("facturas").remove(archivos.map((a) => `${id}/${a.name}`));
  }
  await supabase.rpc("soporte_borrar_negocio", { p_negocio: id });
  revalidatePath("/soporte", "layout");
  redirect("/soporte");
}
