import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import MarcoApp from "@/app/components/app/MarcoApp";
import { enlaceWhatsapp, TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { colones } from "@/lib/motores/fechas";
import { entrarASoporte, ESTADOS } from "../../comun";
import { Extender } from "../../Formularios";

export const metadata: Metadata = { title: "Negocio · Soporte", robots: { index: false } };
export const dynamic = "force-dynamic";

type Ficha = { equipo: { nombre: string; correo: string; rol: string }[]; pagos: { monto: number; metodo: string; estado: string; referencia: string; hasta: string | null; creado: string }[]; bitacora: { accion: string; detalle: Record<string, unknown>; creado: string }[] };
const cuando = (d: string) => new Date(d).toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "medium", timeStyle: "short" });

export default async function SoporteNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, pantalla } = await entrarASoporte(`/soporte/negocio/${id}`);
  if (pantalla) return <MarcoApp negocios={[]}>{pantalla}</MarcoApp>;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: lista }, { data: ficha }] = await Promise.all([supabase.rpc("soporte_negocios"), supabase.rpc("soporte_negocio", { p_negocio: id })]);
  const n = (lista ?? []).find((x) => x.id === id);
  if (!n) notFound();
  const f = ficha as unknown as Ficha;
  // Con permiso del dueño, estas lecturas devuelven datos; sin permiso, la base de datos devuelve nada.
  const conPermiso = !!n.acceso_hasta;
  const [mov, clientes, productos] = conPermiso
    ? await Promise.all([
        supabase.from("movimientos_caja").select("fecha, tipo, concepto, monto").eq("negocio_id", id).order("creado_en", { ascending: false }).limit(10),
        supabase.from("clientes").select("id", { count: "exact", head: true }).eq("negocio_id", id),
        supabase.from("productos").select("id", { count: "exact", head: true }).eq("negocio_id", id),
      ])
    : [null, null, null];

  return (
    <MarcoApp negocios={[]}>
      <header className="app-titulo">
        <Link href="/soporte" className="app-volver"><ArrowLeft aria-hidden="true" /> Soporte</Link>
        <h1>{n.nombre}</h1>
        <p>{TIPOS_NEGOCIO[n.tipo]} · {ESTADOS[n.estado]} · plan {n.plan} · creado el {cuando(n.creado_en)}</p>
        {n.telefono && <p><a className="btn btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(`Hola, te escribimos de Deep por ${n.nombre}.`, n.telefono)}><MessageCircle aria-hidden="true" /> Escribirle</a></p>}
      </header>
      <div className="app-cifras">
        <div><span>Días activos (7)</span><strong>{n.dias_activos}</strong></div>
        <div><span>Caja (7 días)</span><strong>{n.movimientos}</strong></div>
        <div><span>Pedidos (7 días)</span><strong>{n.pedidos}</strong></div>
        <div><span>Facturas (7 días)</span><strong>{n.facturas}</strong></div>
      </div>

      <section className="tarjeta" aria-labelledby="memb-titulo">
        <h2 id="memb-titulo">Membresía</h2>
        <p>{n.estado === "piloto" ? `Piloto hasta el ${n.piloto_hasta}.` : `Próximo cobro: ${n.proximo_cobro ?? "—"}.`}</p>
        <Extender id={n.id} />
        {f.pagos.length > 0 && (
          <ul className="app-lista">{f.pagos.map((p, i) => <li key={i}><span><strong>{colones(Number(p.monto))} · {p.metodo}</strong><span className="app-dato">{cuando(p.creado)} · {p.referencia}{p.hasta ? ` · hasta ${p.hasta}` : ""}</span></span><span className="app-etiqueta">{p.estado}</span></li>)}</ul>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="eq-titulo">
        <h2 id="eq-titulo">Equipo ({f.equipo.length})</h2>
        <ul className="app-lista">{f.equipo.map((m, i) => <li key={i}><span><strong>{m.nombre}</strong><span className="app-dato">{m.rol === "dueno" ? "Dueño" : "Empleado"} · {m.correo}</span></span></li>)}</ul>
      </section>

      <section className="tarjeta" aria-labelledby="datos-titulo">
        <h2 id="datos-titulo">Datos del negocio</h2>
        {!conPermiso ? (
          <p>Sin permiso del dueño, soporte no ve la caja, los clientes ni los pedidos. El dueño puede dar acceso por unas horas en <strong>Negocio y equipo → Soporte de Deep</strong>.</p>
        ) : (
          <>
            <p className="app-aviso">El dueño dio acceso hasta el {cuando(n.acceso_hasta!)}. Solo lectura; queda en su bitácora.</p>
            <p>{clientes?.count ?? 0} clientes · {productos?.count ?? 0} productos</p>
            <h3>Últimos movimientos de caja</h3>
            <ul className="app-lista">{(mov?.data ?? []).map((m, i) => <li key={i}><span><strong>{m.concepto}</strong><span className="app-dato">{m.fecha} · {m.tipo}</span></span><span className="app-monto">{colones(Number(m.monto))}</span></li>)}</ul>
          </>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="bit-titulo">
        <h2 id="bit-titulo">Bitácora</h2>
        <ul className="app-lista">{f.bitacora.map((e, i) => <li key={i}><span><strong>{e.accion}</strong><span className="app-dato">{cuando(e.creado)}</span></span></li>)}</ul>
      </section>
    </MarcoApp>
  );
}
