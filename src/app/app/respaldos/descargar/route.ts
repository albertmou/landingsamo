import { NextResponse } from "next/server";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contexto } from "@/lib/cuentas/sesion";
import { hoyCR } from "@/lib/negocio/caja";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!supabaseConfigurado) return NextResponse.json({ error: "La app todavía no está conectada" }, { status: 503 });
  const { supabase, user, actual } = await contexto();
  if (!user || !actual) return NextResponse.json({ error: "Iniciá sesión" }, { status: 401 });
  const { data, error } = await supabase.rpc("exportar_respaldo", { p_negocio: actual.id });
  if (error) return NextResponse.json({ error: "Solo la persona dueña descarga respaldos" }, { status: 403 });
  return new NextResponse(JSON.stringify(data, null, 1), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="deep-respaldo-${actual.slug}-${hoyCR()}.json"`,
      "cache-control": "no-store",
    },
  });
}
