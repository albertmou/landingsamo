import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import MarcoApp, { NoIncluido, Pendiente } from "@/app/components/app/MarcoApp";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { colones } from "@/lib/motores/fechas";
import { hoyCR } from "@/lib/negocio/caja";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { guardarMinimo } from "../negocio-acciones";
import SubirFactura from "./SubirFactura";

export const metadata: Metadata = { title: "Inventario", robots: { index: false } };

const cantidad = (n: number) => Number(n).toLocaleString("es-CR", { maximumFractionDigits: 2 });

export default async function InventarioPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/inventario");
  if (!actual) redirect("/app");
  if (!incluye(actual, "inventario")) return <MarcoApp negocios={negocios} actual={actual}><NoIncluido modulo="el inventario" /></MarcoApp>;

  const [{ data: productos }, { data: facturas }] = await Promise.all([
    supabase.from("productos").select("id, nombre, unidad, existencias, minimo, ultimo_costo, proveedor, actualizado").eq("negocio_id", actual.id).order("nombre"),
    supabase.from("facturas").select("id, proveedor, fecha, total, moneda, origen, en_caja, datos").eq("negocio_id", actual.id).order("creado_en", { ascending: false }).limit(20),
  ]);
  const bajos = (productos ?? []).filter((p) => p.minimo != null && Number(p.existencias) <= Number(p.minimo));

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Inventario</h1>
        <p>Subí la factura del proveedor y revisala: los productos se suman solos.</p>
      </header>

      <section className="tarjeta" aria-labelledby="subir-titulo">
        <h2 id="subir-titulo">Agregar una factura</h2>
        <SubirFactura negocioId={actual.id} hoy={hoyCR()} />
      </section>

      {bajos.length > 0 && (
        <p className="app-alerta" role="status">
          Queda poco de: {bajos.map((p) => p.nombre).join(", ")}.
        </p>
      )}

      <section className="tarjeta" aria-labelledby="productos-titulo">
        <h2 id="productos-titulo">Productos ({productos?.length ?? 0})</h2>
        {!productos?.length ? (
          <p>Todavía no hay productos. Se agregan solos al guardar tu primera factura.</p>
        ) : (
          <div className="app-tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" className="num">Existencias</th>
                  <th scope="col" className="num">Mínimo</th>
                  <th scope="col" className="num">Último costo</th>
                  <th scope="col" className="ocultar-movil">Proveedor</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => {
                  const bajo = p.minimo != null && Number(p.existencias) <= Number(p.minimo);
                  return (
                    <tr key={p.id} data-bajo={bajo || undefined}>
                      <td>{p.nombre}</td>
                      <td className="num">{cantidad(p.existencias)} {p.unidad}</td>
                      <td className="num">
                        <form action={guardarMinimo} className="app-minimo">
                          <input type="hidden" name="id" value={p.id} />
                          <label className="sr-only" htmlFor={`min-${p.id}`}>Mínimo de {p.nombre}</label>
                          <input id={`min-${p.id}`} name="minimo" inputMode="decimal" defaultValue={p.minimo ?? ""} placeholder="—" />
                          <button type="submit" className="btn btn-sm" aria-label={`Guardar el mínimo de ${p.nombre}`}>OK</button>
                        </form>
                      </td>
                      <td className="num">{p.ultimo_costo != null ? colones(Number(p.ultimo_costo)) : "—"}</td>
                      <td className="ocultar-movil">{p.proveedor ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="facturas-titulo">
        <h2 id="facturas-titulo">Facturas guardadas</h2>
        {!facturas?.length ? (
          <p>Aquí vas a ver cada factura con su imagen original y lo que se anotó.</p>
        ) : (
          <ul className="app-lista">
            {facturas.map((f) => (
              <li key={f.id}>
                <span>
                  <Link href={`/app/inventario/facturas/${f.id}`}><strong>{f.proveedor ?? "Proveedor sin nombre"}</strong></Link>
                  <span className="app-dato">
                    {f.fecha ?? "Sin fecha"} · {Array.isArray((f.datos as { lineas?: unknown[] })?.lineas) ? (f.datos as { lineas: unknown[] }).lineas.length : 0} productos
                    {f.en_caja ? " · anotada en la caja" : ""}
                  </span>
                </span>
                <span className="app-monto">{f.total != null ? (f.moneda === "USD" ? `US$${Number(f.total).toLocaleString("es-CR")}` : colones(Number(f.total))) : "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MarcoApp>
  );
}
