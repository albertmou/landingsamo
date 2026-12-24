import "server-only";
import { cookies } from "next/headers";
import { COOKIE_NEGOCIO } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/tipos";

type Negocio = Database["public"]["Tables"]["negocios"]["Row"];
export type MiNegocio = Pick<Negocio, "id" | "nombre" | "tipo" | "telefono" | "estado" | "piloto_hasta" | "slug" | "avisos"> & {
  rol: Database["public"]["Enums"]["rol_miembro"];
  plan: string;
  modulos: string[]; // módulos del plan; en el piloto, todos
};

export const TODOS_LOS_MODULOS = ["pedidos", "catalogo", "caja", "clientes", "inventario", "agenda", "marketing"];

/** ¿El plan del negocio incluye este módulo? Durante el piloto, todo. */
export const incluye = (n: Pick<MiNegocio, "modulos">, modulo: string) => n.modulos.includes(modulo);

/** La persona con sesión, sus negocios y el que tiene abierto. */
export async function contexto() {
  const supabase = await crearCliente();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, negocios: [] as MiNegocio[], actual: null };

  const { data } = await supabase
    .from("miembros")
    .select("rol, negocios (id, nombre, tipo, telefono, estado, piloto_hasta, slug, avisos, suscripciones (plan_id, planes (modulos)))")
    .eq("usuario_id", user.id)
    .order("creado_en");
  const negocios: MiNegocio[] = (data ?? []).flatMap((m) => {
    if (!m.negocios) return [];
    const { suscripciones, ...n } = m.negocios;
    const s = Array.isArray(suscripciones) ? suscripciones[0] : suscripciones;
    const modulos = n.estado === "piloto" ? TODOS_LOS_MODULOS : (s?.planes?.modulos ?? TODOS_LOS_MODULOS);
    return [{ ...n, rol: m.rol, plan: s?.plan_id ?? "negocio", modulos }];
  });

  const elegido = (await cookies()).get(COOKIE_NEGOCIO)?.value;
  const actual = negocios.find((n) => n.id === elegido) ?? negocios[0] ?? null;
  return { supabase, user, negocios, actual };
}
