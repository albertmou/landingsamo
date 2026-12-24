import { contexto } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { csvCaja, filasACaja, mesValido, rangoConAnterior } from "@/lib/negocio/caja";

// CSV del mes para el contador. La seguridad por fila decide qué filas salen:
// el dueño exporta todo; un empleado, solo lo que anotó.
export async function GET(request: Request) {
  if (!supabaseConfigurado) return new Response("La app todavía no está conectada.", { status: 503 });
  const { supabase, user, actual } = await contexto();
  if (!user || !actual) return new Response("Necesitás iniciar sesión.", { status: 401 });
  const mes = mesValido(new URL(request.url).searchParams.get("mes"));
  const { data } = await supabase
    .from("movimientos_caja")
    .select("id, tipo, concepto, monto, fecha, categoria")
    .eq("negocio_id", actual.id)
    .gte("fecha", `${mes}-01`)
    .lt("fecha", rangoConAnterior(mes).hasta); // hasta el 1 del mes siguiente: no todos los meses tienen 31 días
  return new Response(csvCaja(filasACaja(data ?? []), mes), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="caja-${mes}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
