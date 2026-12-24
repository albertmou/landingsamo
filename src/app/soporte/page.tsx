import type { Metadata } from "next";
import Link from "next/link";
import MarcoApp from "@/app/components/app/MarcoApp";
import Confirmar from "@/app/components/app/Confirmar";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { hoyCR } from "@/lib/negocio/caja";
import { aprobarPago, borrarNegocio } from "./acciones";
import { entrarASoporte, ESTADOS } from "./comun";
import { Rechazar } from "./Formularios";

export const metadata: Metadata = { title: "Soporte", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SoportePage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { supabase, pantalla } = await entrarASoporte("/soporte");
  if (pantalla) return <MarcoApp negocios={[]}>{pantalla}</MarcoApp>;
  const { estado = "" } = await searchParams;
  const [{ data: negocios }, { data: pagos }] = await Promise.all([supabase.rpc("soporte_negocios"), supabase.rpc("soporte_pagos_pendientes")]);
  const hoy = hoyCR();
  const todos = negocios ?? [];
  const lista = estado ? todos.filter((n) => n.estado === estado) : todos;
  const porBorrar = todos.filter((n) => n.estado === "cancelada" && n.borrar_desde && n.borrar_desde <= hoy);
  const cuenta = (e: string) => todos.filter((n) => n.estado === e).length;
  const sinUso = todos.filter((n) => n.estado !== "cancelada" && Number(n.dias_activos) === 0).length;

  return (
    <MarcoApp negocios={[]}>
      <header className="app-titulo"><h1>Soporte de Deep</h1><p>Negocios, pagos por confirmar y uso de los últimos 7 días.</p></header>
      <div className="app-cifras">
        <div><span>Negocios</span><strong>{todos.length}</strong></div>
        <div><span>En piloto</span><strong>{cuenta("piloto")}</strong></div>
        <div><span>Activos</span><strong>{cuenta("activa")}</strong></div>
        <div><span>Sin uso en 7 días</span><strong>{sinUso}</strong></div>
      </div>

      <section className="tarjeta" aria-labelledby="pagos-titulo">
        <h2 id="pagos-titulo">Pagos por confirmar ({pagos?.length ?? 0})</h2>
        {!pagos?.length ? <p>No hay pagos esperando.</p> : (
          <ul className="app-lista">
            {pagos.map((p) => (
              <li key={p.id} className="app-tarea">
                <span><strong>{p.negocio} · {colones(Number(p.monto))}</strong><span className="app-dato">SINPE · comprobante {p.referencia} · detalle esperado «Deep {p.slug}» · {fechaLarga(hoyCR(new Date(p.creado_en)))}</span></span>
                <form action={aprobarPago}><input type="hidden" name="id" value={p.id} /><button type="submit" className="btn btn-primary btn-sm" aria-label={`Confirmar el pago de ${p.negocio}`}>Confirmar</button></form>
                <Rechazar id={p.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="neg-titulo">
        <h2 id="neg-titulo">Negocios</h2>
        <nav aria-label="Filtrar por estado" className="app-filtros">
          <Link href="/soporte" aria-current={!estado ? "true" : undefined}>Todos · {todos.length}</Link>
          {Object.entries(ESTADOS).map(([k, v]) => <Link key={k} href={`/soporte?estado=${k}`} aria-current={estado === k ? "true" : undefined}>{v} · {cuenta(k)}</Link>)}
        </nav>
        <div className="app-tabla-envoltura">
          <table className="app-tabla">
            <thead><tr><th>Negocio</th><th>Estado</th><th>Días activos</th><th>Uso (7 días)</th><th>Próximo cobro</th></tr></thead>
            <tbody>
              {lista.map((n) => (
                <tr key={n.id}>
                  <td><Link href={`/soporte/negocio/${n.id}`}>{n.nombre}</Link>{n.pago_en_revision && <span className="app-etiqueta" data-mensaje="pendiente">Pago</span>}{n.acceso_hasta && <span className="app-etiqueta">Acceso</span>}</td>
                  <td>{ESTADOS[n.estado]} · {n.plan}</td>
                  <td>{n.dias_activos} de 7</td>
                  <td className="app-dato">{n.movimientos} caja · {n.pedidos} pedidos · {n.citas} citas · {n.facturas} facturas</td>
                  <td>{n.estado === "piloto" ? `Piloto hasta ${n.piloto_hasta}` : n.proximo_cobro ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {porBorrar.length > 0 && (
        <section className="tarjeta" aria-labelledby="borrar-titulo">
          <h2 id="borrar-titulo">Por borrar</h2>
          <p className="app-dato">Cancelados que ya pasaron sus 30 días para exportar. Se borran sus datos y sus archivos; no se puede deshacer.</p>
          <ul className="app-lista">
            {porBorrar.map((n) => (
              <li key={n.id}>
                <span><strong>{n.nombre}</strong><span className="app-dato">desde el {n.borrar_desde}</span></span>
                <Confirmar accion={borrarNegocio} campos={{ id: n.id }} etiqueta={`Borrar ${n.nombre}`} pregunta={`¿Borrar ${n.nombre} con todos sus datos y archivos? No se puede deshacer.`}>Borrar</Confirmar>
              </li>
            ))}
          </ul>
        </section>
      )}
    </MarcoApp>
  );
}
