import { NextResponse } from "next/server";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { avanza, estadosDelAviso, firmaValida } from "@/lib/whatsapp/whatsapp";

export const dynamic = "force-dynamic";

// Meta verifica la dirección una vez al configurarla.
export function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === token) return new NextResponse(p.get("hub.challenge") ?? "");
  return new NextResponse("No autorizado", { status: 403 });
}

// Avisos de estado: enviado, entregado, leído o fallido. Firmados por Meta; repetirlos no cambia nada.
export async function POST(req: Request) {
  const cuerpo = await req.text();
  if (!firmaValida(cuerpo, req.headers.get("x-hub-signature-256"), process.env.WHATSAPP_APP_SECRET))
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  const admin = crearClienteAdmin();
  if (!admin) return NextResponse.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 503 });
  let datos: unknown;
  try { datos = JSON.parse(cuerpo); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  for (const s of estadosDelAviso(datos)) {
    const { data: m } = await admin.from("mensajes").select("id, estado").eq("proveedor_id", s.id).maybeSingle();
    if (m && avanza(m.estado, s.estado))
      await admin.from("mensajes").update({ estado: s.estado, ...(s.error ? { error: s.error.slice(0, 500) } : {}) }).eq("id", m.id);
  }
  return NextResponse.json({ ok: true });
}
