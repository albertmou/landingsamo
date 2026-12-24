import { NextResponse } from "next/server";
import { crearClienteAdmin, cronAutorizado } from "@/lib/supabase/admin";
import { encolarRecordatorios, procesarCola } from "@/lib/whatsapp/cola";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Tarea diaria a las 9 a. m. de Costa Rica: recordatorios de mañana, campañas programadas para hoy y reintentos.
export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const admin = crearClienteAdmin();
  if (!admin) return NextResponse.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 503 });
  const encolados = await encolarRecordatorios(admin);
  const cola = await procesarCola(admin, 500);
  return NextResponse.json({ encolados, ...cola });
}
