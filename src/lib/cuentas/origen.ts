import "server-only";
import { headers } from "next/headers";

/** La dirección del sitio tal como la está usando la persona (dominio propio o vista previa). */
export async function origen() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
