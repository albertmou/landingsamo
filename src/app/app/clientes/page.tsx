import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { contexto } from "@/lib/cuentas/sesion";
import { ahoraCR, clientesConFicha, SEGMENTOS } from "@/lib/negocio/agenda";
import { cumpleaneros, SELLOS_META, verTelefono, type Segmento } from "@/lib/motores/clientes";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import ClienteForm from "./ClienteForm";

export const metadata: Metadata = { title: "Clientes", robots: { index: false } };

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ORDEN: Segmento[] = ["frecuente", "alejandose", "nuevo", "dormido"];

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ q?: string; grupo?: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/clientes");
  if (!actual) redirect("/app");

  const { q = "", grupo = "" } = await searchParams;
  const hoy = ahoraCR().fecha;
  const [{ data: filas }, { data: visitas }] = await Promise.all([
    supabase.from("clientes").select("id, nombre, telefono, cumple, acepta, sellos_usados, creado_en").eq("negocio_id", actual.id).order("nombre"),
    supabase.from("visitas").select("cliente_id, ref, fecha, monto, detalle").eq("negocio_id", actual.id),
  ]);
  const todos = clientesConFicha(filas ?? [], visitas ?? [], hoy);
  const buscado = sinTildes(q.trim());
  const digitos = q.replace(/\D/g, "");
  const elegido = (ORDEN as string[]).includes(grupo) ? (grupo as Segmento) : null;
  const lista = todos
    .filter((c) => (!elegido || c.ficha.segmento === elegido) && (!buscado || sinTildes(c.nombre).includes(buscado) || (digitos.length >= 3 && c.telefono.includes(digitos))))
    .sort((a, b) => (b.ficha.ultima ?? "").localeCompare(a.ficha.ultima ?? "") || a.nombre.localeCompare(b.nombre));
  const cuantos = (s: Segmento) => todos.filter((c) => c.ficha.segmento === s).length;
  const cumplen = cumpleaneros(todos, hoy, 7);
  const premios = todos.filter((c) => c.ficha.premio);
  const enlace = (g: string) => `/app/clientes?${new URLSearchParams({ ...(q ? { q } : {}), ...(g ? { grupo: g } : {}) })}`;

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Clientes</h1>
        <p>Se suman solos con cada cita cumplida y cada pedido con teléfono. También podés agregarlos a mano.</p>
      </header>

      {(cumplen.length > 0 || premios.length > 0) && (
        <section className="tarjeta" aria-labelledby="atencion-titulo">
          <h2 id="atencion-titulo">Para tener en cuenta</h2>
          <ul className="app-lista">
            {cumplen.map(({ cliente, fecha }) => (
              <li key={`c-${cliente.id}`}><span>🎂 <Link href={`/app/clientes/${cliente.id}`}>{cliente.nombre}</Link> cumple años {fecha === hoy ? "hoy" : `el ${fechaLarga(fecha)}`}</span></li>
            ))}
            {premios.map((c) => (
              <li key={`p-${c.id}`}><span>🎁 <Link href={`/app/clientes/${c.id}`}>{c.nombre}</Link> completó su tarjeta de {SELLOS_META} sellos</span></li>
            ))}
          </ul>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">Tus clientes ({todos.length})</h2>
        <form className="app-buscar" role="search">
          {elegido && <input type="hidden" name="grupo" value={elegido} />}
          <label htmlFor="b-q" className="sr-only">Buscar por nombre o teléfono</label>
          <input id="b-q" name="q" defaultValue={q} placeholder="Buscar por nombre o teléfono" type="search" />
          <button type="submit" className="btn btn-sm" aria-label="Buscar"><Search aria-hidden="true" /></button>
        </form>
        <nav aria-label="Grupos de clientes" className="app-filtros">
          <Link href={enlace("")} aria-current={!elegido ? "true" : undefined}>Todos · {todos.length}</Link>
          {ORDEN.map((s) => (
            <Link key={s} href={enlace(s)} aria-current={elegido === s ? "true" : undefined}>{SEGMENTOS[s].grupo} · {cuantos(s)}</Link>
          ))}
        </nav>
        {elegido && <p className="app-nota">{SEGMENTOS[elegido].consejo}</p>}
        {lista.length === 0 ? (
          <p>{todos.length ? "Nadie coincide con esa búsqueda." : "Todavía no hay clientes. Aparecen solos cuando se cumple una cita o entra un pedido con teléfono."}</p>
        ) : (
          <ul className="app-lista">
            {lista.map((c) => (
              <li key={c.id}>
                <span>
                  <Link href={`/app/clientes/${c.id}`}><strong>{c.nombre}</strong></Link>
                  <span className="app-dato">
                    {verTelefono(c.telefono)} · {c.ficha.visitas} visita{c.ficha.visitas === 1 ? "" : "s"}
                    {c.ficha.diasSinVenir == null ? "" : c.ficha.diasSinVenir === 0 ? " · vino hoy" : ` · última hace ${c.ficha.diasSinVenir} día${c.ficha.diasSinVenir === 1 ? "" : "s"}`}
                  </span>
                </span>
                <span className="app-cliente-lado">
                  <span className="app-etiqueta" data-segmento={c.ficha.segmento}>{SEGMENTOS[c.ficha.segmento].uno}</span>
                  <span className="app-monto-chico">{colones(c.ficha.gastado)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="nuevo-titulo">
        <h2 id="nuevo-titulo">Agregar un cliente</h2>
        <ClienteForm />
      </section>
    </MarcoApp>
  );
}
