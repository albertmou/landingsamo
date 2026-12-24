"use server";

import { revalidatePath } from "next/cache";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { crearCliente } from "@/lib/supabase/server";
import { procesarDespues } from "./marketing-acciones";
import { lineasDelCarrito, recetaDesdeFormulario, revisarArticulo, type LineaPedido } from "@/lib/negocio/catalogo";

export type EstadoArticulo = { ok?: boolean; error?: string; errores?: Partial<Record<string, string>> };

export async function guardarArticulo(_: EstadoArticulo, f: FormData): Promise<EstadoArticulo> {
  const revisado = revisarArticulo(Object.fromEntries(f));
  if (!revisado.ok) return { errores: revisado.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { data: productos } = await supabase.from("productos").select("clave").eq("negocio_id", actual.id);
  const receta = recetaDesdeFormulario(f.getAll("producto"), f.getAll("cantidad"), (productos ?? []).map((p) => p.clave));
  const id = String(f.get("id") ?? "");
  const fila = { ...revisado.datos, receta };
  const { error } = id
    ? await supabase.from("articulos").update(fila).eq("negocio_id", actual.id).eq("id", id)
    : await supabase.from("articulos").insert({ ...fila, negocio_id: actual.id });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app/catalogo");
  return { ok: true };
}

export async function alternarArticulo(f: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("articulos").update({ activo: f.get("activo") === "si" }).eq("negocio_id", actual.id).eq("id", String(f.get("id")));
  revalidatePath("/app/catalogo");
}

export async function borrarArticulo(f: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("articulos").delete().eq("negocio_id", actual.id).eq("id", String(f.get("id")));
  revalidatePath("/app/catalogo");
}

export async function avanzarPedido(f: FormData) {
  const { supabase } = await contexto();
  await supabase.rpc("avanzar_pedido", { p_id: String(f.get("id")) });
  revalidatePath("/app/pedidos");
}

export async function cancelarPedido(f: FormData) {
  const { supabase } = await contexto();
  await supabase.rpc("cancelar_pedido", { p_id: String(f.get("id")) });
  revalidatePath("/app/pedidos");
}

export type ResultadoPedido =
  | { ok: true; total: number; lineas: LineaPedido[] }
  | { ok: false; error: string };

/** Pedido desde el catálogo público. No necesita sesión: la base de datos valida todo. */
export async function pedirPublico(entrada: {
  slug: string;
  nombre: string;
  telefono: string;
  acepta: boolean;
  notas: string;
  carrito: Record<string, number>;
}): Promise<ResultadoPedido> {
  const supabase = await crearCliente();
  const { data, error } = await supabase.rpc("crear_pedido_publico", {
    p_slug: String(entrada.slug),
    p_nombre: String(entrada.nombre ?? ""),
    p_telefono: String(entrada.telefono ?? ""),
    p_acepta: Boolean(entrada.acepta),
    p_notas: String(entrada.notas ?? ""),
    p_lineas: lineasDelCarrito(entrada.carrito ?? {}),
  });
  const fila = data?.[0];
  if (error || !fila) return { ok: false, error: mensajeError(error) };
  await procesarDespues(); // si el negocio activó el aviso de pedidos, le llega ya
  return { ok: true, total: Number(fila.total), lineas: fila.lineas as unknown as LineaPedido[] };
}
