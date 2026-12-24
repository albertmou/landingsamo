import "server-only";
import { notFound, redirect } from "next/navigation";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import SegundoPaso from "./SegundoPaso";

/** Devuelve el cliente si es equipo de Deep con segundo paso; si falta el paso, la pantalla para darlo. */
export async function entrarASoporte(ruta: string) {
  if (!supabaseConfigurado) notFound(); // sin base de datos no hay panel
  const supabase = await crearCliente();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/entrar?siguiente=${ruta}`);
  const { data } = await supabase.rpc("soy_deep");
  const yo = (data ?? {}) as { miembro?: boolean; verificado?: boolean };
  if (!yo.miembro) notFound(); // no se revela que el panel existe
  if (!yo.verificado) return { supabase, pantalla: <SegundoPaso /> };
  return { supabase, pantalla: null };
}

export const ESTADOS: Record<string, string> = { piloto: "Piloto", activa: "Activa", atrasada: "Atrasada", solo_lectura: "Solo lectura", cancelada: "Cancelada" };
