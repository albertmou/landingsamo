"use server";

import { revalidatePath } from "next/cache";
import { mensajeError, revisarNegocio, type Errores } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { CUMPLE, mensajeConCupon, revisarRespaldo, VOLVER } from "@/lib/negocio/panel";

/** Crea (o reutiliza) el cupón y devuelve el mensaje listo para WhatsApp. */
export async function prepararCupon(tipo: "cumple" | "volver", clienteId: string): Promise<{ mensaje?: string; error?: string }> {
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const regla = tipo === "cumple" ? CUMPLE : VOLVER;
  const [{ data, error }, { data: cliente }] = await Promise.all([
    supabase.rpc("dar_cupon", { p_cliente: clienteId, p_motivo: regla.motivo, p_descuento: regla.descuento, p_dias: regla.dias }),
    supabase.from("clientes").select("nombre").eq("id", clienteId).maybeSingle(),
  ]);
  if (error || !data?.[0] || !cliente) return { error: mensajeError(error) || "No encontramos ese cliente." };
  // Sin refrescar el panel: la tarea sigue a la vista con su botón de WhatsApp y desaparece en la próxima visita.
  return { mensaje: mensajeConCupon(tipo, cliente.nombre, actual.nombre, data[0]) };
}

export type EstadoCupon = { ok?: string; error?: string };
export async function canjearCupon(_: EstadoCupon, f: FormData): Promise<EstadoCupon> {
  const codigo = String(f.get("codigo") ?? "").trim();
  if (!codigo) return { error: "Escribí el código del cupón." };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { data, error } = await supabase.rpc("usar_cupon", { p_negocio: actual.id, p_codigo: codigo });
  if (error || !data?.[0]) return { error: mensajeError(error) };
  return { ok: `Cupón válido: ${data[0].descuento}% de descuento para ${data[0].cliente} (${data[0].motivo}). Ya quedó marcado como usado.` };
}

export type EstadoNegocio = { ok?: boolean; error?: string; errores?: Errores };
export async function guardarNegocio(_: EstadoNegocio, f: FormData): Promise<EstadoNegocio> {
  const r = revisarNegocio(Object.fromEntries(f));
  if (!r.ok) return { errores: r.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { error } = await supabase.from("negocios").update(r.datos).eq("id", actual.id);
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app", "layout");
  return { ok: true };
}

// Respaldos ------------------------------------------------------------------------
export async function guardarRespaldo() {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.rpc("guardar_respaldo", { p_negocio: actual.id });
  revalidatePath("/app/respaldos");
}

export type EstadoRestaurar = { ok?: string; error?: string };
export async function restaurarArchivo(_: EstadoRestaurar, f: FormData): Promise<EstadoRestaurar> {
  const archivo = f.get("archivo");
  if (!(archivo instanceof File) || !archivo.size) return { error: "Elegí el archivo del respaldo." };
  if (archivo.size > 9_500_000) return { error: "El archivo es demasiado grande para un respaldo de Deep." };
  const r = revisarRespaldo(await archivo.text());
  if (!r.ok) return { error: r.error };
  if (f.get("confirmo") !== "si") return { error: "Marcá la casilla para confirmar que querés reemplazar los datos actuales." };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { data, error } = await supabase.rpc("restaurar_respaldo", { p_negocio: actual.id, p_datos: r.datos as never });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app", "layout");
  return { ok: `Listo: se restauraron ${data} registros (${r.resumen}). Lo que había antes quedó guardado como respaldo, por si necesitás deshacerlo.` };
}

export async function restaurarGuardado(f: FormData) {
  const { supabase } = await contexto();
  await supabase.rpc("restaurar_guardado", { p_respaldo: String(f.get("id")) });
  revalidatePath("/app", "layout");
}

// Soporte de Deep ---------------------------------------------------------------------
export async function darAccesoSoporte() {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.rpc("dar_acceso_soporte", { p_negocio: actual.id, p_horas: 48 });
  revalidatePath("/app/negocio");
}

export async function quitarAccesoSoporte() {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.rpc("quitar_acceso_soporte", { p_negocio: actual.id });
  revalidatePath("/app/negocio");
}
