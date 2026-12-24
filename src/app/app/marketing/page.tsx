import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import MarcoApp, { NoIncluido, Pendiente } from "@/app/components/app/MarcoApp";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { ahoraCR, clientesConFicha } from "@/lib/negocio/agenda";
import { destinatarios, ESTADOS_MENSAJE, PUBLICOS, resultadosCampana, TIPOS_MENSAJE, type Publico } from "@/lib/negocio/marketing";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { configWhatsapp } from "@/lib/whatsapp/whatsapp";
import CampanaForm from "./CampanaForm";

export const metadata: Metadata = { title: "Marketing", robots: { index: false } };

export default async function MarketingPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/marketing");
  if (!actual) redirect("/app");
  if (!incluye(actual, "marketing")) return <MarcoApp negocios={negocios} actual={actual}><NoIncluido modulo="el marketing" /></MarcoApp>;
  if (actual.rol !== "dueno") return <MarcoApp negocios={negocios} actual={actual}><p className="app-nota">El marketing lo maneja la persona dueña del negocio.</p></MarcoApp>;

  const hoy = ahoraCR().fecha;
  const [{ data: clientes }, { data: visitas }, { data: campanas }, { data: envios }, { data: mensajes }] = await Promise.all([
    supabase.from("clientes").select("id, nombre, telefono, cumple, acepta, sellos_usados, creado_en").eq("negocio_id", actual.id),
    supabase.from("visitas").select("cliente_id, ref, fecha, monto, detalle").eq("negocio_id", actual.id),
    supabase.from("campanas").select("id, nombre, publico, enviar_en, automatica, creada_en").eq("negocio_id", actual.id).order("creada_en", { ascending: false }),
    supabase.from("campana_envios").select("campana_id, cliente_id, enviado_en").eq("negocio_id", actual.id),
    supabase.from("mensajes").select("id, tipo, texto, estado, error, creado_en, enviado_en").eq("negocio_id", actual.id).order("creado_en", { ascending: false }).limit(15),
  ]);
  const todos = clientesConFicha(clientes ?? [], visitas ?? [], hoy);
  const conteos = Object.fromEntries((Object.keys(PUBLICOS) as Publico[]).map((p) => [p, destinatarios(todos, p).length])) as Record<Publico, number>;
  const sinPermiso = todos.filter((c) => !c.acepta).length;
  const automatico = !!configWhatsapp();

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <h1>Marketing</h1>
        <p>Mensajes para que tus clientes vuelvan, con un cupón para cada uno y el resultado de cada campaña.</p>
      </header>

      <div className="app-cifras">
        <div><span>Aceptan promociones</span><strong>{conteos.todos}</strong></div>
        <div><span>Frecuentes</span><strong>{conteos.frecuente}</strong></div>
        <div><span>Vienen menos</span><strong>{conteos.alejandose}</strong></div>
        <div><span>Dejaron de venir</span><strong>{conteos.dormido}</strong></div>
      </div>
      {sinPermiso > 0 && <p className="app-nota">{sinPermiso} cliente{sinPermiso === 1 ? "" : "s"} no aceptó recibir promociones y no recibe campañas.</p>}

      <section className="tarjeta" aria-labelledby="nueva-titulo">
        <h2 id="nueva-titulo">Nueva campaña</h2>
        <p className="app-dato">
          {automatico ? "Podés mandarla sola por el WhatsApp de Deep o una por una desde tu celular." : "Se envía desde tu WhatsApp, una persona a la vez, con el mensaje ya escrito."}
        </p>
        <CampanaForm conteos={conteos} negocio={actual.nombre} hoy={hoy} />
      </section>

      <section className="tarjeta" aria-labelledby="camp-titulo">
        <h2 id="camp-titulo">Campañas</h2>
        {!campanas?.length ? <p>Todavía no hay campañas.</p> : (
          <ul className="app-lista">
            {campanas.map((k) => {
              const r = resultadosCampana((envios ?? []).filter((e) => e.campana_id === k.id), visitas ?? []);
              return (
                <li key={k.id}>
                  <span>
                    <Link href={`/app/marketing/${k.id}`}><strong>{k.nombre}</strong></Link>
                    <span className="app-dato">{PUBLICOS[k.publico as Publico]} · {fechaLarga(k.enviar_en)} · enviada a {r.enviados} de {r.total}</span>
                  </span>
                  <span className="app-cliente-lado">
                    <span className="app-monto-chico">{r.volvieron} volvieron</span>
                    <span className="app-dato">{colones(r.ventas)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="msj-titulo">
        <h2 id="msj-titulo">Mensajes automáticos</h2>
        {!automatico ? (
          <p>El WhatsApp automático todavía no está conectado. Cuando Deep lo active, los recordatorios, los avisos de pedidos y las campañas pueden salir solos. Se configuran en <Link href="/app/negocio">Negocio y equipo</Link>.</p>
        ) : !mensajes?.length ? <p>Todavía no salió ningún mensaje automático. Activalos en <Link href="/app/negocio">Negocio y equipo</Link>.</p> : (
          <ul className="app-lista">
            {mensajes.map((m) => (
              <li key={m.id}>
                <span><strong>{TIPOS_MENSAJE[m.tipo]}</strong><span className="app-dato">{m.texto.slice(0, 110)}{m.texto.length > 110 ? "…" : ""}</span>{m.error && <span className="falta">{m.error}</span>}</span>
                <span className="app-etiqueta" data-mensaje={m.estado}>{ESTADOS_MENSAJE[m.estado]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MarcoApp>
  );
}
