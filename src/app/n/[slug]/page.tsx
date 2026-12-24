import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/app/components/marca/Logo";
import { TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import type { ArticuloPublico } from "@/lib/negocio/catalogo";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import Pedir from "./Pedir";

async function cargar(slug: string) {
  if (!supabaseConfigurado) return null;
  const supabase = await crearCliente();
  const { data } = await supabase.rpc("ver_catalogo", { p_slug: slug });
  return data?.[0] ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const n = await cargar((await params).slug);
  return n ? { title: `Pedí en ${n.negocio}`, description: `Catálogo y pedidos de ${n.negocio}, con Deep.` } : { title: "Catálogo", robots: { index: false } };
}

export default async function CatalogoPublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = await cargar(slug);
  const articulos = ((n?.articulos ?? []) as ArticuloPublico[]).map((a) => ({ ...a, precio: Number(a.precio) }));

  return (
    <div className="landing publico">
      <main className="ancho publico-cuerpo">
        {!n ? (
          <section className="tarjeta">
            <h1>No encontramos este catálogo</h1>
            <p className="lead">Revisá que el link esté completo o pedile uno nuevo al negocio.</p>
          </section>
        ) : (
          <>
            <header className="publico-cabeza">
              <p className="app-dato">{TIPOS_NEGOCIO[n.tipo]}</p>
              <h1>{n.negocio}</h1>
            </header>
            {!n.abierto ? (
              <p className="app-nota">Este negocio no está recibiendo pedidos en línea por ahora.</p>
            ) : articulos.length === 0 ? (
              <p className="app-nota">El catálogo todavía está vacío. Volvé pronto.</p>
            ) : (
              <Pedir slug={slug} negocio={n.negocio} telefono={n.telefono} articulos={articulos} />
            )}
          </>
        )}
        <p className="publico-hecho">
          Hecho con <Link href="/" aria-label="Deep"><Logo /></Link>
        </p>
      </main>
    </div>
  );
}
