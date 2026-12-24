"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { horarioDesdeFormulario, revisarCliente, revisarServicio } from "@/lib/negocio/agenda";
import { normalizarTelefono } from "@/lib/motores/clientes";
import { crearCliente } from "@/lib/supabase/server";

export type Estado = { ok?: boolean; error?: string; errores?: Partial<Record<string, string>>; id?: string };

const refrescar = () => {
  revalidatePath("/app/agenda", "layout");
  revalidatePath("/app/clientes", "layout");
};

// Servicios y horario (solo la persona dueña; la base de datos lo hace cumplir) -----------
export async function guardarServicio(_: Estado, f: FormData): Promise<Estado> {
  const r = revisarServicio(Object.fromEntries(f));
  if (!r.ok) return { errores: r.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const id = String(f.get("id") ?? "");
  const { error } = id
    ? await supabase.from("servicios").update(r.datos).eq("negocio_id", actual.id).eq("id", id)
    : await supabase.from("servicios").insert({ ...r.datos, negocio_id: actual.id });
  if (error) return { error: mensajeError(error) };
  refrescar();
  return { ok: true };
}

export async function alternarServicio(f: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("servicios").update({ activo: f.get("activo") === "si" }).eq("negocio_id", actual.id).eq("id", String(f.get("id")));
  refrescar();
}

export async function guardarHorario(_: Estado, f: FormData): Promise<Estado> {
  const r = horarioDesdeFormulario(Object.fromEntries(f));
  if (!r.ok) return { errores: r.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { error } = await supabase.rpc("guardar_horario", { p_negocio: actual.id, p_filas: r.filas });
  if (error) return { error: mensajeError(error) };
  refrescar();
  return { ok: true };
}

// Citas desde la app ------------------------------------------------------------------
export async function anotarCita(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const nombre = String(f.get("nombre") ?? "").trim().replace(/\s+/g, " ");
  const telefono = normalizarTelefono(String(f.get("telefono") ?? ""));
  const fecha = String(f.get("fecha") ?? "");
  const hora = String(f.get("hora") ?? "");
  const errores: Partial<Record<string, string>> = {};
  if (!nombre) errores.nombre = "Escribí el nombre.";
  if (!telefono) errores.telefono = "Escribí un teléfono de 8 dígitos.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) errores.fecha = "Elegí la fecha.";
  if (!/^\d{2}:\d{2}$/.test(hora)) errores.hora = "Elegí la hora.";
  const { data: servicio } = await supabase.from("servicios").select("id, minutos, precio").eq("negocio_id", actual.id).eq("id", String(f.get("servicio") ?? "")).maybeSingle();
  if (!servicio) errores.servicio = "Elegí el servicio.";
  if (Object.keys(errores).length || !servicio || !telefono) return { errores };
  const { error } = await supabase.from("citas").insert({
    negocio_id: actual.id, servicio_id: servicio.id, nombre, telefono, fecha, hora,
    minutos: servicio.minutos, precio: servicio.precio, notas: String(f.get("notas") ?? "").trim().slice(0, 300),
  });
  if (error) return { error: mensajeError(error) };
  refrescar();
  return { ok: true };
}

export async function cambiarEstadoCita(f: FormData) {
  const { supabase } = await contexto();
  await supabase.rpc("cambiar_estado_cita", { p_id: String(f.get("id")), p_estado: String(f.get("estado")) });
  refrescar();
}

export async function reprogramarCita(_: Estado, f: FormData): Promise<Estado> {
  const { supabase } = await contexto();
  const fecha = String(f.get("fecha") ?? "");
  const hora = String(f.get("hora") ?? "");
  if (!fecha || !hora) return { error: "Elegí la nueva fecha y hora." };
  const { error } = await supabase.rpc("reprogramar_cita", { p_id: String(f.get("id")), p_fecha: fecha, p_hora: hora });
  if (error) return { error: mensajeError(error) };
  refrescar();
  return { ok: true };
}

export async function marcarRecordada(id: string) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("citas").update({ recordada: true }).eq("negocio_id", actual.id).eq("id", id);
  refrescar();
}

// Reserva pública: sin sesión, la base de datos valida todo ------------------------------------
export async function reservarPublico(e: {
  slug: string; servicio: string; fecha: string; hora: string; nombre: string; telefono: string; acepta: boolean; notas: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await crearCliente();
  const { error } = await supabase.rpc("reservar_cita_publica", {
    p_slug: String(e.slug), p_servicio: String(e.servicio), p_fecha: String(e.fecha), p_hora: String(e.hora),
    p_nombre: String(e.nombre ?? ""), p_telefono: String(e.telefono ?? ""), p_acepta: Boolean(e.acepta), p_notas: String(e.notas ?? ""),
  });
  return error ? { ok: false, error: mensajeError(error) } : { ok: true };
}

// Clientes -------------------------------------------------------------------------------------
export async function guardarCliente(_: Estado, f: FormData): Promise<Estado> {
  const r = revisarCliente(Object.fromEntries(f));
  if (!r.ok) return { errores: r.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const id = String(f.get("id") ?? "");
  const fila = { ...r.datos, acepta: f.get("acepta") === "si" };
  const { data, error } = id
    ? await supabase.from("clientes").update(fila).eq("negocio_id", actual.id).eq("id", id).select("id").single()
    : await supabase.from("clientes").insert({ ...fila, negocio_id: actual.id }).select("id").single();
  if (error) return { error: error.code === "23505" ? "Ya hay un cliente con ese teléfono." : mensajeError(error) };
  refrescar();
  return { ok: true, id: data.id };
}

export async function canjearPremio(f: FormData) {
  const { supabase } = await contexto();
  await supabase.rpc("canjear_premio", { p_cliente: String(f.get("id")) });
  refrescar();
}

export async function borrarCliente(f: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("clientes").delete().eq("negocio_id", actual.id).eq("id", String(f.get("id")));
  refrescar();
  redirect("/app/clientes");
}
