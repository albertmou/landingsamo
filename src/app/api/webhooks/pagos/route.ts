import { NextResponse } from "next/server";
import { firmaValida, traducirAviso } from "@/lib/cobros/pasarela";
import { crearClienteAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Aviso de la pasarela: pago con tarjeta aprobado o rechazado. Firmado; repetirlo no cobra dos veces.
export async function POST(req: Request) {
  const cuerpo = await req.text();
  if (!firmaValida(cuerpo, req.headers.get("x-deep-firma"), process.env.PAGOS_WEBHOOK_SECRET))
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  let datos: unknown;
  try { datos = JSON.parse(cuerpo); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  const aviso = traducirAviso(datos);
  if (!aviso) return NextResponse.json({ ignorado: true });
  const admin = crearClienteAdmin();
  if (!admin) return NextResponse.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 503 });
  const { data, error } = await admin.rpc("pago_de_pasarela", {
    p_evento: aviso.evento, p_negocio: aviso.negocio, p_monto: aviso.monto, p_referencia: aviso.referencia, p_aprobado: aviso.aprobado,
  });
  // Un error aquí hace que la pasarela reintente más tarde, que es lo que queremos.
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ resultado: data });
}
