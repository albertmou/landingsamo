import "server-only";
import { cookies } from "next/headers";
import { COOKIE_NEGOCIO } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/tipos";

type Negocio = Database["public"]["Tables"]["negocios"]["Row"];
export type MiNegocio = Pick<Negocio, "id" | "nombre" | "tipo" | "telefono" | "estado" | "piloto_hasta" | "slug" | "avisos"> & {
  rol: Database["public"]["Enums"]["rol_miembro"];
};

/** La persona con sesión, sus negocios y el que tiene abierto. */
export async function contexto() {
  const supabase = await crearCliente();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, negocios: [] as MiNegocio[], actual: null };

  const { data } = await supabase
    .from("miembros")
    .select("rol, negocios (id, nombre, tipo, telefono, estado, piloto_hasta, slug, avisos)")
    .eq("usuario_id", user.id)
    .order("creado_en");
  const negocios: MiNegocio[] = (data ?? []).flatMap((m) => (m.negocios ? [{ ...m.negocios, rol: m.rol }] : []));

  const elegido = (await cookies()).get(COOKIE_NEGOCIO)?.value;
  const actual = negocios.find((n) => n.id === elegido) ?? negocios[0] ?? null;
  return { supabase, user, negocios, actual };
}
