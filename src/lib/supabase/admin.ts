import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./tipos";

/**
 * Cliente con la clave secreta de Supabase: salta la seguridad por fila. Solo para
 * tareas del servidor sin persona detrás (tareas programadas, webhooks). Nunca se
 * usa en una página ni llega al navegador.
 */
export function crearClienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) return null;
  return createClient<Database>(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Las tareas programadas de Vercel mandan "Authorization: Bearer <CRON_SECRET>". */
export function cronAutorizado(req: Request) {
  const secreto = process.env.CRON_SECRET;
  return !!secreto && req.headers.get("authorization") === `Bearer ${secreto}`;
}
