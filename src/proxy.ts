import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseConfigurado, supabaseKey, supabaseUrl } from "@/lib/supabase/config";

// Renueva la sesión en cada visita a la app y manda a /entrar a quien no la tiene.
export async function proxy(request: NextRequest) {
  if (!supabaseConfigurado) return NextResponse.next();

  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
      },
    },
  });

  // getUser() valida la sesión con el servidor de autenticación (no confía en la cookie).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (request.nextUrl.pathname.startsWith("/app") || request.nextUrl.pathname.startsWith("/soporte"))) {
    const entrar = request.nextUrl.clone();
    entrar.pathname = "/entrar";
    entrar.search = `?siguiente=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(entrar);
  }
  return respuesta;
}

export const config = {
  matcher: ["/app/:path*", "/soporte/:path*", "/soporte", "/entrar", "/invitacion/:path*"],
};
