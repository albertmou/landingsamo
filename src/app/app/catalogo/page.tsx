import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { origen } from "@/lib/cuentas/origen";
import { contexto } from "@/lib/cuentas/sesion";
import { enlaceCatalogo, porCategoria } from "@/lib/negocio/catalogo";
import { supabaseConfigurado } from "@/lib/supabase/config";
import Articulo from "./Articulo";
import ArticuloForm from "./ArticuloForm";
import Compartir from "./Compartir";

export const metadata: Metadata = { title: "Catálogo", robots: { index: false } };

export default async function CatalogoPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/catalogo");
  if (!actual) redirect("/app");

  const [{ data: articulos }, { data: productos }] = await Promise.all([
    supabase.from("articulos").select("id, nombre, precio, categoria, descripcion, activo, receta").eq("negocio_id", actual.id).order("orden").order("nombre"),
    supabase.from("productos").select("clave, nombre, unidad").eq("negocio_id", actual.id).order("nombre"),
  ]);
  const esDueno = actual.rol === "dueno";
  const enlace = enlaceCatalogo(await origen(), actual.slug);
  const tinta = "#0b2f3a";
  const [svg, png] = await Promise.all([
    QRCode.toString(enlace, { type: "svg", margin: 1, color: { dark: tinta, light: "#ffffff" } }),
    QRCode.toDataURL(enlace, { width: 1024, margin: 2, color: { dark: tinta, light: "#ffffff" } }),
  ]);
  const lista = (articulos ?? []).map((a) => ({ ...a, precio: Number(a.precio), receta: (a.receta as { producto: string; cantidad: number }[]) ?? [] }));

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Catálogo</h1>
        <p>Lo que tus clientes ven y piden desde el link o el código QR.</p>
      </header>

      <section className="tarjeta app-qr" aria-labelledby="qr-titulo">
        <div className="app-qr-codigo" role="img" aria-label={`Código QR que abre ${enlace}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <h2 id="qr-titulo">Tu link para pedidos</h2>
          <p className="app-url">{enlace}</p>
          <p className="app-dato">Imprimí el QR para las mesas o el mostrador, o mandá el link por WhatsApp.</p>
          <Compartir enlace={enlace} negocio={actual.nombre} png={png} />
        </div>
      </section>

      {esDueno && (
        <section className="tarjeta" aria-labelledby="nuevo-titulo">
          <h2 id="nuevo-titulo">Agregar un producto</h2>
          <ArticuloForm productos={productos ?? []} />
        </section>
      )}

      <section className="tarjeta" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">Productos del catálogo ({lista.length})</h2>
        {!esDueno && <p className="app-nota">Solo la persona dueña puede cambiar el catálogo y los precios.</p>}
        {lista.length === 0 ? (
          <p>Todavía no hay productos. Agregá el primero para que tus clientes puedan pedir.</p>
        ) : (
          porCategoria(lista).map(([categoria, items]) => (
            <div key={categoria} className="app-grupo">
              <h3>{categoria}</h3>
              <ul className="app-lista">
                {items.map((a) => <Articulo key={a.id} a={a} productos={productos ?? []} esDueno={esDueno} />)}
              </ul>
            </div>
          ))
        )}
      </section>
    </MarcoApp>
  );
}
