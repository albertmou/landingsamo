import { NextResponse } from "next/server";
import { crearClienteAdmin, cronAutorizado } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Tarea diaria (vercel.json), 3 a. m. de Costa Rica: estados de las membresías y un respaldo de cada negocio.
export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const admin = crearClienteAdmin();
  if (!admin) return NextResponse.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 503 });
  // Primero los estados de las membresías (los avisos de cobro salen a las 9 a. m. con la cola).
  const ciclo = await admin.rpc("ciclo_membresias");
  const respaldos = await admin.rpc("respaldos_diarios");
  const error = ciclo.error ?? respaldos.error;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ membresias: ciclo.data, respaldos: respaldos.data });
}
