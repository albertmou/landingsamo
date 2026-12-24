// Conexión con Supabase. Sin estas variables la app muestra "configuración
// pendiente" en vez de fallar, igual que la lectura de facturas sin su clave.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey);

// Cookie con el negocio que la persona tiene abierto (si es miembro de varios).
export const COOKIE_NEGOCIO = "deep-negocio";
