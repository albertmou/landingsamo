import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, CircleCheck, Download, Lightbulb } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { analyze, type Tone } from "@/app/demos/caja/insights";
import { contexto } from "@/lib/cuentas/sesion";
import { filasACaja, hoyCR, mesValido, rangoConAnterior, totales } from "@/lib/negocio/caja";
import { colones } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { borrarMovimiento } from "../negocio-acciones";
import FormMovimiento from "./FormMovimiento";

export const metadata: Metadata = { title: "Caja", robots: { index: false } };

const icono: Record<Tone, typeof Lightbulb> = { alert: AlertTriangle, warn: AlertTriangle, info: Lightbulb, good: CircleCheck };

const nombreMes = (mes: string) => {
  const [y, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
};
const moverMes = (mes: string, d: number) => {
  const [y, m] = mes.split("-").map(Number);
  const f = new Date(Date.UTC(y, m - 1 + d, 1));
  return `${f.getUTCFullYear()}-${String(f.getUTCMonth() + 1).padStart(2, "0")}`;
};

export default async function CajaPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/caja");
  if (!actual) redirect("/app");

  const hoy = hoyCR();
  const mes = mesValido((await searchParams).mes);
  const { desde, hasta } = rangoConAnterior(mes);
  const { data: filas } = await supabase
    .from("movimientos_caja")
    .select("id, tipo, concepto, monto, fecha, categoria")
    .eq("negocio_id", actual.id)
    .gte("fecha", desde)
    .lt("fecha", hasta)
    .order("fecha", { ascending: false })
    .order("creado_en", { ascending: false });

  const entries = filasACaja(filas ?? []);
  const delMes = entries.filter((e) => e.date.startsWith(mes));
  const esDueno = actual.rol === "dueno";
  const t = totales(entries, mes);
  const consejos = esDueno ? analyze(entries, mes, hoy) : [];

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Caja</h1>
        <nav aria-label="Mes" className="app-meses">
          <Link href={`/app/caja?mes=${moverMes(mes, -1)}`} aria-label="Mes anterior">←</Link>
          <span>{nombreMes(mes).replace(/^./, (c) => c.toUpperCase())}</span>
          {mes < hoy.slice(0, 7) && <Link href={`/app/caja?mes=${moverMes(mes, 1)}`} aria-label="Mes siguiente">→</Link>}
        </nav>
      </header>

      {esDueno ? (
        <section aria-label="Resumen del mes" className="app-cifras">
          <div><span>Ventas</span><strong>{colones(t.ventas)}</strong></div>
          <div><span>Gastos</span><strong>{colones(t.gastos)}</strong></div>
          <div><span>Utilidad</span><strong className={t.utilidad < 0 ? "negativo" : "positivo"}>{colones(t.utilidad)}</strong></div>
          <div><span>Margen</span><strong>{t.margen}%</strong></div>
        </section>
      ) : (
        <p className="app-nota">Ves solo lo que vos anotaste. Los totales y la utilidad del negocio los ve la persona dueña.</p>
      )}

      {consejos.length > 0 && (
        <section className="tarjeta" aria-labelledby="consejos-titulo">
          <h2 id="consejos-titulo">Consejos para tu negocio</h2>
          <ul className="app-consejos">
            {consejos.map((c) => {
              const Icono = icono[c.tone];
              return (
                <li key={c.id} data-tono={c.tone}>
                  <Icono aria-hidden="true" />
                  <span>
                    <strong>{c.title}</strong>
                    <span className="app-dato">{c.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="chico">Consejos generales calculados con lo que anotás. No reemplazan a tu contador.</p>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="anotar-titulo">
        <h2 id="anotar-titulo">Anotar</h2>
        <FormMovimiento hoy={hoy} />
      </section>

      <section className="tarjeta" aria-labelledby="movs-titulo">
        <div className="app-fila">
          <h2 id="movs-titulo">Movimientos de {nombreMes(mes)}</h2>
          {delMes.length > 0 && (
            <a href={`/app/caja/csv?mes=${mes}`} className="btn btn-sm">
              <Download aria-hidden="true" /> Exportar CSV
            </a>
          )}
        </div>
        {delMes.length === 0 ? (
          <p>No hay movimientos en este mes. Anotá el primero arriba.</p>
        ) : (
          <ul className="app-lista">
            {delMes.map((e) => (
              <li key={e.id}>
                <span>
                  <strong>{e.concept}</strong>
                  <span className="app-dato">
                    {e.date}
                    {e.type === "gasto" ? ` · ${e.category}` : " · Venta"}
                  </span>
                </span>
                <span className="app-monto" data-tipo={e.type}>
                  {e.type === "venta" ? "+" : "−"}
                  {colones(e.amount)}
                </span>
                {esDueno && (
                  <Confirmar accion={borrarMovimiento} campos={{ id: e.id }} pregunta={`¿Borrar "${e.concept}"? No se puede deshacer.`} etiqueta={`Borrar ${e.concept}`}>
                    Borrar
                  </Confirmar>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </MarcoApp>
  );
}
