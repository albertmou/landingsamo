import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./config";
import type { Database } from "./tipos";

// Cliente para componentes de servidor, acciones y rutas. Usa la sesión de la
// persona (sus cookies), así que la seguridad por fila de la base de datos aplica.
export async function crearCliente() {
  const almacen = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) almacen.set(name, value, options);
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies; el
          // proxy ya renueva la sesión en cada solicitud.
        }
      },
    },
  });
}
