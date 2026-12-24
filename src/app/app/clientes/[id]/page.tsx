import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { ahoraCR, clientesConFicha, SEGMENTOS } from "@/lib/negocio/agenda";
import { SELLOS_META, verTelefono } from "@/lib/motores/clientes";
import { colones, fechaLarga, hora12 } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { borrarCliente, canjearPremio } from "../../agenda-acciones";
import ClienteForm from "../ClienteForm";

export const metadata: Metadata = { title: "Cliente", robots: { index: false } };

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  const { id } = await params;
  if (!user) redirect(`/entrar?siguiente=/app/clientes/${id}`);
  if (!actual) redirect("/app");
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [{ data: fila }, { data: visitas }] = await Promise.all([
    supabase.from("clientes").select("id, nombre, telefono, cumple, acepta, sellos_usados, creado_en").eq("negocio_id", actual.id).eq("id", id).maybeSingle(),
    supabase.from("visitas").select("cliente_id, ref, fecha, monto, detalle").eq("negocio_id", actual.id).eq("cliente_id", id).order("fecha", { ascending: false }),
  ]);
  if (!fila) notFound();
  const { data: proximas } = await supabase.from("citas").select("id, fecha, hora").eq("negocio_id", actual.id).eq("telefono", fila.telefono)
    .in("estado", ["pendiente", "confirmada"]).gte("fecha", ahoraCR().fecha).order("fecha").order("hora").limit(5);
  const [c] = clientesConFicha([fila], visitas ?? [], ahoraCR().fecha);
  const f = c.ficha;
  const sellos = Math.min(f.sellos, SELLOS_META);

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <Link href="/app/clientes" className="app-volver"><ArrowLeft aria-hidden="true" /> Clientes</Link>
        <div className="app-fila">
          <h1>{c.nombre}</h1>
          <span className="app-etiqueta" data-segmento={f.segmento}>{SEGMENTOS[f.segmento].uno}</span>
        </div>
        <p>{verTelefono(c.telefono)} · {c.acepta ? "acepta promociones" : "no aceptó promociones"}{c.cumple ? ` · cumple el ${Number(c.cumple.slice(3))} de ${new Date(2000, Number(c.cumple.slice(0, 2)) - 1).toLocaleDateString("es-CR", { month: "long" })}` : ""}</p>
        <div className="botones">
          <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(`Hola ${c.nombre.split(" ")[0]}, te saludamos de ${actual.nombre}.`, c.telefono)}>
            <MessageCircle aria-hidden="true" /> Escribirle
          </a>
        </div>
      </header>

      <div className="app-cifras">
        <div><span>Visitas</span><strong>{f.visitas}</strong></div>
        <div><span>Ha gastado</span><strong>{colones(f.gastado)}</strong></div>
        <div><span>Viene cada</span><strong>{f.cadaCuanto != null ? `${Math.round(f.cadaCuanto)} días` : "—"}</strong></div>
        <div><span>Última visita</span><strong>{f.diasSinVenir == null ? "—" : f.diasSinVenir === 0 ? "Hoy" : `Hace ${f.diasSinVenir} día${f.diasSinVenir === 1 ? "" : "s"}`}</strong></div>
      </div>
      <p className="app-nota">{SEGMENTOS[f.segmento].consejo}</p>

      <section className="tarjeta" aria-labelledby="sellos-titulo">
        <h2 id="sellos-titulo">Tarjeta de sellos</h2>
        <p className="app-sellos" role="img" aria-label={`${sellos} de ${SELLOS_META} sellos`}>
          {Array.from({ length: SELLOS_META }, (_, i) => <span key={i} data-lleno={i < sellos || undefined} />)}
        </p>
        <p>{f.premio ? "¡Completó la tarjeta! Ya puede recibir su premio." : `Le faltan ${SELLOS_META - sellos} visita${SELLOS_META - sellos === 1 ? "" : "s"} para el premio.`}</p>
        {f.premio && (
          <Confirmar accion={canjearPremio} campos={{ id: c.id }} pregunta={`¿Entregar el premio a ${c.nombre}? La tarjeta vuelve a empezar.`} etiqueta={`Entregar el premio a ${c.nombre}`}>
            Entregar premio
          </Confirmar>
        )}
      </section>

      {!!proximas?.length && (
        <section className="tarjeta" aria-labelledby="prox-titulo">
          <h2 id="prox-titulo">Próximas citas</h2>
          <ul className="app-lista">
            {proximas.map((x) => (
              <li key={x.id}><Link href={`/app/agenda?dia=${x.fecha}`}>{fechaLarga(x.fecha)} · {hora12(x.hora.slice(0, 5))}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="hist-titulo">
        <h2 id="hist-titulo">Historial</h2>
        {!visitas?.length ? <p>Todavía no tiene visitas registradas.</p> : (
          <ul className="app-lista">
            {visitas.map((v) => (
              <li key={v.ref}>
                <span><strong>{v.detalle || (v.ref.startsWith("pedido") ? "Pedido" : "Visita")}</strong><span className="app-dato">{fechaLarga(v.fecha)}</span></span>
                <span className="app-monto">{colones(Number(v.monto))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="editar-titulo">
        <h2 id="editar-titulo">Datos</h2>
        <ClienteForm inicial={fila} />
        {actual.rol === "dueno" && (
          <div className="botones">
            <Confirmar accion={borrarCliente} campos={{ id: c.id }} pregunta={`¿Borrar a ${c.nombre} y todo su historial? No se puede deshacer.`} etiqueta={`Borrar a ${c.nombre}`}>
              Borrar cliente
            </Confirmar>
          </div>
        )}
      </section>
    </MarcoApp>
  );
}
