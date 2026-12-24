"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  enlaceInvitacion,
  mensajeError,
  mensajeInvitacion,
  revisarInvitacion,
  revisarNegocio,
  type Errores,
} from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { COOKIE_NEGOCIO } from "@/lib/supabase/config";

export type Estado = { error?: string; errores?: Errores; enlace?: string; mensaje?: string };

const UN_ANO = 60 * 60 * 24 * 365;

async function abrirNegocio(id: string) {
  (await cookies()).set(COOKIE_NEGOCIO, id, { path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: UN_ANO });
}

async function origen() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function crearNegocio(_: Estado, formulario: FormData): Promise<Estado> {
  const revisado = revisarNegocio(Object.fromEntries(formulario));
  if (!revisado.ok) return { errores: revisado.errores };
  const { supabase, user } = await contexto();
  if (!user) redirect("/entrar");
  const { nombre, tipo, telefono } = revisado.datos;
  const { data, error } = await supabase.rpc("crear_negocio", { p_nombre: nombre, p_tipo: tipo, p_telefono: telefono ?? undefined });
  if (error || !data) return { error: mensajeError(error) };
  await abrirNegocio(data);
  redirect("/app");
}

export async function invitar(_: Estado, formulario: FormData): Promise<Estado> {
  const revisado = revisarInvitacion(Object.fromEntries(formulario));
  if (!revisado.ok) return { errores: revisado.errores };
  const { supabase, actual } = await contexto();
  if (!actual) redirect("/app");
  const { data, error } = await supabase
    .from("invitaciones")
    .insert({ negocio_id: actual.id, nombre: revisado.datos.nombre, rol: revisado.datos.rol })
    .select("token")
    .single();
  if (error || !data) return { error: mensajeError(error) };
  const enlace = enlaceInvitacion(await origen(), data.token);
  revalidatePath("/app");
  return { enlace, mensaje: mensajeInvitacion({ ...revisado.datos, negocio: actual.nombre, enlace }) };
}

export async function revocarInvitacion(formulario: FormData) {
  const { supabase } = await contexto();
  await supabase.from("invitaciones").update({ revocada: true }).eq("id", String(formulario.get("id")));
  revalidatePath("/app");
}

export async function quitarMiembro(formulario: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("miembros").delete().eq("negocio_id", actual.id).eq("usuario_id", String(formulario.get("usuario")));
  revalidatePath("/app");
}

export async function elegirNegocio(formulario: FormData) {
  await abrirNegocio(String(formulario.get("id")));
  redirect("/app");
}

export async function aceptarInvitacion(_: Estado, formulario: FormData): Promise<Estado> {
  const { supabase, user } = await contexto();
  const token = String(formulario.get("token"));
  if (!user) redirect(`/entrar?siguiente=${encodeURIComponent(`/invitacion/${token}`)}`);
  const { data, error } = await supabase.rpc("aceptar_invitacion", { p_token: token });
  if (error || !data) return { error: mensajeError(error) };
  await abrirNegocio(data);
  redirect("/app");
}

export async function salir() {
  const { supabase } = await contexto();
  await supabase.auth.signOut();
  (await cookies()).delete(COOKIE_NEGOCIO);
  redirect("/");
}
