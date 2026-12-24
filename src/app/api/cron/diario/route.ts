import { NextResponse } from "next/server";
import { crearClienteAdmin, cronAutorizado } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Tarea diaria (vercel.json): un respaldo de cada negocio activo.
export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const admin = crearClienteAdmin();
  if (!admin) return NextResponse.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 503 });
  const { data, error } = await admin.rpc("respaldos_diarios");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ respaldos: data });
}
