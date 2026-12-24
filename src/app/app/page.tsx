import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, CalendarCheck, CircleCheck, CircleHelp, Circle, DatabaseBackup, Package, ShoppingBag, Store, Users, Wallet } from "lucide-react";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { ROLES, TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { ahoraCR, clientesConFicha } from "@/lib/negocio/agenda";
import { manana, primerosPasos, resumenHoy, tareasDelDia } from "@/lib/negocio/panel";
import { fechaLarga, hora12 } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import CanjearCupon from "./CanjearCupon";
import CrearNegocio from "./CrearNegocio";
import Tarea from "./Tarea";

export const metadata: Metadata = { title: "Panel del día", robots: { index: false } };

const ACCESOS = [
  { icon: CalendarCheck, nombre: "Agenda", texto: "Citas y recordatorios", href: "/app/agenda" },
  { icon: ShoppingBag, nombre: "Pedidos", texto: "Lo que piden por el link o el QR", href: "/app/pedidos" },
  { icon: Users, nombre: "Clientes", texto: "Quién vuelve y quién se aleja", href: "/app/clientes" },
  { icon: Wallet, nombre: "Caja", texto: "Ventas y gastos del mes", href: "/app/caja" },
  { icon: Package, nombre: "Inventario", texto: "Facturas y existencias", href: "/app/inventario" },
];

export default async function PanelPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app");
  if (!actual) return <MarcoApp negocios={[]}><CrearNegocio /></MarcoApp>;

  const esDueno = actual.rol === "dueno";
  const { fecha: hoy } = ahoraCR();
  const n = actual.id;
  const cuenta = { count: "exact" as const, head: true };
  const [caja, pedidos, citasHoy, citasManana, productos, clientes, visitas, cupones, equipo, articulos, servicios, horarios, movimientos] = await Promise.all([
    supabase.from("movimientos_caja").select("tipo, monto").eq("negocio_id", n).eq("fecha", hoy),
    supabase.from("pedidos").select("id, nombre, total, estado").eq("negocio_id", n).in("estado", ["nuevo", "preparando", "listo"]).order("creado_en"),
    supabase.from("citas").select("id, nombre, hora, estado").eq("negocio_id", n).eq("fecha", hoy).neq("estado", "cancelada").order("hora"),
    supabase.from("citas").select("id, nombre, telefono, hora, servicios (nombre)").eq("negocio_id", n).eq("fecha", manana(hoy)).eq("recordada", false).in("estado", ["pendiente", "confirmada"]).order("hora"),
    supabase.from("productos").select("clave, nombre, unidad, existencias, minimo, ultimo_costo, proveedor").eq("negocio_id", n),
    supabase.from("clientes").select("id, nombre, telefono, cumple, acepta, sellos_usados, creado_en").eq("negocio_id", n),
    supabase.from("visitas").select("cliente_id, ref, fecha, monto, detalle").eq("negocio_id", n),
    supabase.from("cupones").select("cliente_id, motivo").eq("negocio_id", n).is("usado", null).gte("vence", hoy),
    supabase.from("miembros").select("usuario_id", cuenta).eq("negocio_id", n),
    supabase.from("articulos").select("id", cuenta).eq("negocio_id", n),
    supabase.from("servicios").select("id", cuenta).eq("negocio_id", n),
    supabase.from("horarios").select("id", cuenta).eq("negocio_id", n),
    supabase.from("movimientos_caja").select("id", cuenta).eq("negocio_id", n),
  ]);

  const suma = (tipo: string) => (caja.data ?? []).filter((m) => m.tipo === tipo).reduce((s, m) => s + Number(m.monto), 0);
  const cifras = resumenHoy({
    ventas: suma("venta"), gastos: suma("gasto"), pedidosEnCurso: pedidos.data?.length ?? 0,
    citasHoy: citasHoy.data?.length ?? 0, citasCumplidas: (citasHoy.data ?? []).filter((c) => c.estado === "cumplida").length,
  });
  const tareas = tareasDelDia({
    negocio: actual.nombre, hoy,
    productos: productos.data ?? [],
    citasManana: (citasManana.data ?? []).map((c) => ({ ...c, servicio: (c.servicios as { nombre: string } | null)?.nombre ?? "tu servicio" })),
    clientes: clientesConFicha(clientes.data ?? [], visitas.data ?? [], hoy),
    cupones: cupones.data ?? [],
  }).filter((t) => esDueno || t.tipo !== "compra");
  const pasos = esDueno
    ? primerosPasos({ tipo: actual.tipo, telefono: actual.telefono, equipo: equipo.count ?? 1, articulos: articulos.count ?? 0, servicios: servicios.count ?? 0,
        horarios: horarios.count ?? 0, movimientos: movimientos.count ?? 0, productos: productos.data?.length ?? 0 })
    : [];
  const faltan = pasos.filter((p) => !p.hecho).length;
  const pilotoHasta = actual.estado === "piloto" && actual.piloto_hasta ? ` · Piloto gratis hasta el ${fechaLarga(actual.piloto_hasta)}` : "";

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo app-fila">
        <div>
          <h1>{actual.nombre}</h1>
          <p>{fechaLarga(hoy).replace(/^./, (c) => c.toUpperCase())} · {TIPOS_NEGOCIO[actual.tipo]} · {ROLES[actual.rol]}{pilotoHasta}</p>
        </div>
        <nav aria-label="Ajustes" className="botones">
          <Link href="/app/negocio" className="btn btn-sm"><Store aria-hidden="true" /> Negocio y equipo</Link>
          {esDueno && <Link href="/app/respaldos" className="btn btn-sm"><DatabaseBackup aria-hidden="true" /> Respaldos</Link>}
          <Link href="/app/membresia" className="btn btn-sm"><BadgeCheck aria-hidden="true" /> Membresía</Link>
          <Link href="/app/ayuda" className="btn btn-sm"><CircleHelp aria-hidden="true" /> Ayuda</Link>
        </nav>
      </header>

      {faltan > 0 && (
        <section className="tarjeta app-pasos" aria-labelledby="pasos-titulo">
          <h2 id="pasos-titulo">Bienvenida: dejá tu negocio listo</h2>
          <p className="app-dato">{pasos.length - faltan} de {pasos.length} pasos hechos.</p>
          <ol>
            {pasos.map((p) => (
              <li key={p.id} data-hecho={p.hecho || undefined}>
                {p.hecho ? <CircleCheck aria-label="Hecho" /> : <Circle aria-label="Pendiente" />}
                {p.hecho ? <span>{p.titulo}</span> : <Link href={p.href}>{p.titulo}</Link>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="app-cifras">
        {cifras.filter((c) => esDueno || c.nombre !== "Gastos de hoy").map((c) => (
          <div key={c.nombre}><span>{c.nombre}</span><strong>{c.valor}</strong></div>
        ))}
      </div>
      {!esDueno && <p className="app-nota">Las ventas de hoy que ves son las que anotaste vos.</p>}

      <section className="tarjeta" aria-labelledby="tareas-titulo">
        <h2 id="tareas-titulo">Para hacer hoy</h2>
        {tareas.length === 0 ? <p>Nada pendiente por ahora. 🎉</p> : <ul className="app-lista">{tareas.map((t) => <Tarea key={t.id} t={t} />)}</ul>}
      </section>

      {((pedidos.data?.length ?? 0) > 0 || (citasHoy.data?.length ?? 0) > 0) && (
        <div className="app-dos">
          <section className="tarjeta" aria-labelledby="ped-titulo">
            <h2 id="ped-titulo">Pedidos en curso</h2>
            {pedidos.data?.length ? (
              <ul className="app-lista">{pedidos.data.map((p) => (
                <li key={p.id}><span><strong>{p.nombre}</strong><span className="app-dato">{p.estado === "nuevo" ? "Nuevo, sin aceptar" : p.estado === "listo" ? "Listo para entregar" : "Preparando"}</span></span></li>
              ))}</ul>
            ) : <p>No hay pedidos en curso.</p>}
            <Link href="/app/pedidos">Ir a pedidos</Link>
          </section>
          <section className="tarjeta" aria-labelledby="citas-titulo">
            <h2 id="citas-titulo">Citas de hoy</h2>
            {citasHoy.data?.length ? (
              <ul className="app-lista">{citasHoy.data.map((c) => (
                <li key={c.id}><span><strong>{hora12(c.hora.slice(0, 5))} · {c.nombre}</strong><span className="app-dato">{c.estado === "cumplida" ? "Vino" : c.estado === "ausente" ? "No vino" : c.estado === "confirmada" ? "Confirmada" : "Por confirmar"}</span></span></li>
              ))}</ul>
            ) : <p>No hay citas hoy.</p>}
            <Link href="/app/agenda">Ir a la agenda</Link>
          </section>
        </div>
      )}

      <section className="tarjeta" aria-labelledby="cupon-titulo">
        <h2 id="cupon-titulo">Canjear un cupón</h2>
        <p className="app-dato">Cuando un cliente te muestre su cupón, escribí el código para validarlo.</p>
        <CanjearCupon />
      </section>

      <section className="tarjeta" aria-labelledby="accesos-titulo">
        <h2 id="accesos-titulo">Ir a</h2>
        <ul className="app-proximos">
          {ACCESOS.filter((a) => incluye(actual, a.href.slice(5))).map(({ icon: Icon, nombre, texto, href }) => (
            <li key={nombre}><Icon aria-hidden="true" /><Link href={href}><strong>{nombre}</strong></Link><span className="app-dato">{texto}</span></li>
          ))}
        </ul>
      </section>
    </MarcoApp>
  );
}
