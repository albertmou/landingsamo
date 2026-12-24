import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { contexto } from "@/lib/cuentas/sesion";
import type { InvoiceData } from "@/lib/facturas/schema";
import { colones } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Factura", robots: { index: false } };

export default async function FacturaPage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { id } = await params;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect(`/entrar?siguiente=/app/inventario/facturas/${id}`);
  if (!actual) redirect("/app");

  // RLS: si la factura es de otro negocio, simplemente no aparece.
  const { data: f } = await supabase.from("facturas").select("*").eq("id", id).eq("negocio_id", actual.id).maybeSingle();
  if (!f) notFound();
  const datos = f.datos as unknown as InvoiceData;
  // Enlace temporal (10 minutos) al original: el archivo nunca es público.
  const firmado = f.archivo ? (await supabase.storage.from("facturas").createSignedUrl(f.archivo, 600)).data?.signedUrl : null;
  const esPdf = f.archivo?.endsWith(".pdf");

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <p><Link href="/app/inventario">← Volver al inventario</Link></p>
      <header className="app-titulo">
        <h1>{f.proveedor ?? "Factura"}</h1>
        <p>{[f.numero && `N.º ${f.numero}`, f.fecha, f.origen === "ia" ? "leída automáticamente" : "llenada a mano", f.en_caja && "anotada en la caja"].filter(Boolean).join(" · ")}</p>
      </header>
      <section className="tarjeta app-revision">
        <div>
          {firmado ? (
            esPdf ? (
              <a href={firmado} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Abrir el PDF original</a>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- enlace firmado y temporal del almacenamiento
              <img src={firmado} alt={`Factura de ${f.proveedor ?? "proveedor"}`} />
            )
          ) : (
            <p className="app-nota">Esta factura se guardó sin imagen.</p>
          )}
        </div>
        <div className="app-tabla">
          <table>
            <thead>
              <tr><th scope="col">Producto</th><th scope="col" className="num">Cantidad</th><th scope="col" className="num">Total</th></tr>
            </thead>
            <tbody>
              {datos.lineas.map((l, i) => (
                <tr key={i}>
                  <td>{l.descripcion}</td>
                  <td className="num">{l.cantidad != null ? `${l.cantidad} ${l.unidad ?? ""}` : "—"}</td>
                  <td className="num">{l.total != null ? colones(l.total) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><th scope="row" colSpan={2} className="num">Total</th><td className="num">{f.total != null ? colones(Number(f.total)) : "—"}</td></tr>
            </tfoot>
          </table>
        </div>
      </section>
    </MarcoApp>
  );
}
