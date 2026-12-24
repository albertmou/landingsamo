import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { contexto } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { guardarRespaldo, restaurarGuardado } from "../panel-acciones";
import Restaurar from "./Restaurar";

export const metadata: Metadata = { title: "Respaldos", robots: { index: false } };

const cuando = (d: string) => new Date(d).toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "long", timeStyle: "short" });
const MOTIVO: Record<string, string> = { diario: "Automático diario", manual: "Guardado a mano", "antes de restaurar": "Copia antes de restaurar" };

export default async function RespaldosPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/respaldos");
  if (!actual) redirect("/app");
  const esDueno = actual.rol === "dueno";
  const { data: lista } = esDueno
    ? await supabase.from("respaldos").select("id, motivo, filas, creado_en").eq("negocio_id", actual.id).order("creado_en", { ascending: false })
    : { data: [] };

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <Link href="/app" className="app-volver"><ArrowLeft aria-hidden="true" /> Panel</Link>
        <h1>Respaldos</h1>
        <p>Deep guarda una copia de todos tus datos cada día. También podés descargarla y guardarla vos.</p>
      </header>
      {!esDueno ? (
        <p className="app-nota">Solo la persona dueña ve y restaura los respaldos.</p>
      ) : (
        <>
          <section className="tarjeta" aria-labelledby="desc-titulo">
            <h2 id="desc-titulo">Copia de hoy</h2>
            <p>Caja, inventario, facturas, catálogo, pedidos, clientes, cupones, servicios, horario y citas. Las imágenes de las facturas se quedan guardadas en Deep y no van en el archivo.</p>
            <div className="botones">
              <a className="btn btn-primary btn-sm" href="/app/respaldos/descargar" download><Download aria-hidden="true" /> Descargar respaldo</a>
              <form action={guardarRespaldo}><button type="submit" className="btn btn-sm">Guardar una copia ahora</button></form>
            </div>
          </section>

          <section className="tarjeta" aria-labelledby="lista-titulo">
            <h2 id="lista-titulo">Copias guardadas</h2>
            {!lista?.length ? <p>Todavía no hay copias. La primera automática se guarda esta noche.</p> : (
              <ul className="app-lista">
                {lista.map((r) => (
                  <li key={r.id}>
                    <span><strong>{cuando(r.creado_en)}</strong><span className="app-dato">{MOTIVO[r.motivo] ?? r.motivo} · {r.filas} registros</span></span>
                    <Confirmar accion={restaurarGuardado} campos={{ id: r.id }} etiqueta={`Volver a la copia del ${cuando(r.creado_en)}`}
                      pregunta={`¿Volver a como estaba todo el ${cuando(r.creado_en)}? Lo de ahora se guarda antes como copia, por si querés deshacerlo.`}>
                      Volver a esta copia
                    </Confirmar>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="tarjeta" aria-labelledby="rest-titulo">
            <h2 id="rest-titulo">Restaurar desde un archivo</h2>
            <p className="app-dato">Para recuperar un respaldo que descargaste antes.</p>
            <Restaurar />
          </section>
        </>
      )}
    </MarcoApp>
  );
}
