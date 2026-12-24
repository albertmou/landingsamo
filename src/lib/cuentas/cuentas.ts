// Reglas de las cuentas que no dependen de la base de datos: se prueban solas
// (cuentas.test.ts) y las usan las acciones del servidor y los formularios.

export const TIPOS_NEGOCIO = {
  soda: "Soda o restaurante",
  pulperia: "Pulpería o minisúper",
  salon: "Salón o barbería",
  ferreteria: "Ferretería o tienda",
  panaderia: "Panadería o repostería",
  servicios: "Servicios profesionales",
  otro: "Otro",
} as const;
export type TipoNegocio = keyof typeof TIPOS_NEGOCIO;

export const ROLES = { dueno: "Dueño", empleado: "Empleado" } as const;
export type Rol = keyof typeof ROLES;

export type Errores = Partial<Record<string, string>>;

export type DatosNegocio = { nombre: string; tipo: TipoNegocio; telefono: string | null };

/** Revisa el formulario de "crear negocio". Devuelve los datos limpios o los errores por campo. */
export function revisarNegocio(entrada: { nombre?: unknown; tipo?: unknown; telefono?: unknown }):
  | { ok: true; datos: DatosNegocio }
  | { ok: false; errores: Errores } {
  const errores: Errores = {};
  const nombre = String(entrada.nombre ?? "").trim().replace(/\s+/g, " ");
  const tipo = String(entrada.tipo ?? "");
  const telefono = String(entrada.telefono ?? "").replace(/\D/g, "");
  if (nombre.length < 2) errores.nombre = "Escribí el nombre del negocio.";
  else if (nombre.length > 80) errores.nombre = "El nombre puede tener hasta 80 letras.";
  if (!(tipo in TIPOS_NEGOCIO)) errores.tipo = "Elegí el tipo de negocio.";
  if (telefono && telefono.length !== 8) errores.telefono = "Escribí un número de 8 dígitos.";
  if (Object.keys(errores).length) return { ok: false, errores };
  return { ok: true, datos: { nombre, tipo: tipo as TipoNegocio, telefono: telefono || null } };
}

/** Revisa el formulario de "invitar a alguien". */
export function revisarInvitacion(entrada: { nombre?: unknown; rol?: unknown }):
  | { ok: true; datos: { nombre: string; rol: Rol } }
  | { ok: false; errores: Errores } {
  const nombre = String(entrada.nombre ?? "").trim().replace(/\s+/g, " ");
  const rol = String(entrada.rol ?? "empleado");
  const errores: Errores = {};
  if (!nombre) errores.nombre = "Escribí el nombre de la persona.";
  else if (nombre.length > 80) errores.nombre = "El nombre puede tener hasta 80 letras.";
  if (!(rol in ROLES)) errores.rol = "Elegí un rol.";
  if (Object.keys(errores).length) return { ok: false, errores };
  return { ok: true, datos: { nombre, rol: rol as Rol } };
}

export function revisarCorreo(valor: unknown): string | null {
  const correo = String(valor ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo) ? correo : null;
}

export const revisarCodigo = (valor: unknown): string | null => {
  const codigo = String(valor ?? "").replace(/\D/g, "");
  return codigo.length === 6 ? codigo : null;
};

/**
 * Adónde ir después de entrar. Solo rutas internas: un enlace de afuera no puede
 * usar /entrar para mandar a alguien a otro sitio.
 */
export function destinoSeguro(siguiente: unknown, porDefecto = "/app"): string {
  const ruta = typeof siguiente === "string" ? siguiente : "";
  if (!ruta.startsWith("/") || ruta.startsWith("//") || ruta.startsWith("/\\") || /[\r\n]/.test(ruta)) return porDefecto;
  return ruta;
}

export const enlaceInvitacion = (origen: string, token: string) => `${origen.replace(/\/$/, "")}/invitacion/${token}`;

export function mensajeInvitacion(p: { nombre: string; negocio: string; rol: Rol; enlace: string }) {
  const como = p.rol === "dueno" ? "como dueño" : "a su equipo";
  return `Hola, ${p.nombre}. ${p.negocio} te invita ${como} en Deep. Entrá con este enlace (vence en 7 días): ${p.enlace}`;
}

export const enlaceWhatsapp = (texto: string, telefono?: string) =>
  `https://wa.me/${telefono ? `506${telefono.replace(/\D/g, "").slice(-8)}` : ""}?text=${encodeURIComponent(texto)}`;

/** Traduce los errores de la base de datos a algo que la persona entienda. */
export function mensajeError(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "";
  if (error.code === "P0001" && error.message) return error.message; // mensajes escritos en las funciones SQL
  if (error.code === "23P01") return "Ese espacio ya está ocupado por otra cita. Elegí otra hora.";
  if (error.code === "28000") return "Necesitás iniciar sesión otra vez.";
  if (error.code === "42501") return "No tenés permiso para hacer eso en este negocio.";
  return "Algo salió mal. Intentá de nuevo en un momento.";
}
