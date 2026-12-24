"use server";

import { revalidatePath } from "next/cache";
import { mensajeError } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { InvoiceSchema } from "@/lib/facturas/schema";
import { lineasParaInventario, revisarMovimiento } from "@/lib/negocio/caja";

export type EstadoForm = { ok?: boolean; error?: string; errores?: Partial<Record<string, string>> };

export async function anotarMovimiento(_: EstadoForm, formulario: FormData): Promise<EstadoForm> {
  const revisado = revisarMovimiento(Object.fromEntries(formulario));
  if (!revisado.ok) return { errores: revisado.errores };
  const { supabase, actual } = await contexto();
  if (!actual) return { error: "Abrí un negocio primero." };
  const { error } = await supabase.from("movimientos_caja").insert({ negocio_id: actual.id, ...revisado.datos });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/app/caja");
  return { ok: true };
}

export async function borrarMovimiento(formulario: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  await supabase.from("movimientos_caja").delete().eq("negocio_id", actual.id).eq("id", String(formulario.get("id")));
  revalidatePath("/app/caja");
}

export async function guardarMinimo(formulario: FormData) {
  const { supabase, actual } = await contexto();
  if (!actual) return;
  const valor = String(formulario.get("minimo") ?? "").trim().replace(",", ".");
  const minimo = valor === "" ? null : Number(valor);
  if (minimo !== null && (!Number.isFinite(minimo) || minimo < 0)) return;
  await supabase.from("productos").update({ minimo }).eq("negocio_id", actual.id).eq("id", String(formulario.get("id")));
  revalidatePath("/app/inventario");
}

export type ResultadoFactura = { ok: true; id: string; productos: number } | { ok: false; error: string };

/** Registra una factura ya revisada. El archivo original ya se subió desde el navegador. */
export async function registrarFactura(entrada: {
  datos: unknown;
  archivo: string | null;
  origen: "ia" | "manual";
  enCaja: boolean;
}): Promise<ResultadoFactura> {
  const datos = InvoiceSchema.safeParse(entrada.datos);
  if (!datos.success) return { ok: false, error: "Los datos de la factura no están completos. Revisalos." };
  const { supabase, actual } = await contexto();
  if (!actual) return { ok: false, error: "Abrí un negocio primero." };
  const lineas = lineasParaInventario(datos.data);
  if (!lineas.length) return { ok: false, error: "Agregá al menos un producto con cantidad." };
  const { data, error } = await supabase.rpc("registrar_factura", {
    p_negocio: actual.id,
    p_datos: datos.data,
    p_lineas: lineas,
    p_archivo: entrada.archivo ?? "", // vacío = factura sin archivo
    p_origen: entrada.origen === "ia" ? "ia" : "manual",
    p_en_caja: Boolean(entrada.enCaja),
  });
  if (error || !data) return { ok: false, error: mensajeError(error) };
  revalidatePath("/app/inventario");
  revalidatePath("/app/caja");
  return { ok: true, id: data, productos: lineas.length };
}
