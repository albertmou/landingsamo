import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { NoIncluido, Pendiente } from "@/app/components/app/MarcoApp";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { ESTADOS_MENSAJE, PUBLICOS, resultadosCampana, type Publico } from "@/lib/negocio/marketing";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { configWhatsapp } from "@/lib/whatsapp/whatsapp";
import { borrarCampana, enviarAutomatica } from "../../marketing-acciones";
import EnviarUno from "./EnviarUno";

export const metadata: Metadata = { title: "Campaña", robots: { index: false } };

export default async function CampanaPage({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { id } = await params;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect(`/entrar?siguiente=/app/marketing/${id}`);
  if (!actual) redirect("/app");
  if (!incluye(actual, "marketing")) return <MarcoApp negocios={negocios} actual={actual}><NoIncluido modulo="el marketing" /></MarcoApp>;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: k } = await supabase.from("campanas").select("*").eq("negocio_id", actual.id).eq("id", id).maybeSingle();
  if (!k) notFound();
  const [{ data: envios }, { data: visitas }, { data: cola }] = await Promise.all([
    supabase.from("campana_envios").select("id, cliente_id, mensaje, cupon, enviado_en, clientes (nombre, telefono)").eq("campana_id", id).order("id"),
    supabase.from("visitas").select("cliente_id, fecha, monto").eq("negocio_id", actual.id),
    supabase.from("mensajes").select("ref, estado").eq("negocio_id", actual.id).eq("tipo", "campana"),
  ]);
  const estadoCola = new Map((cola ?? []).map((m) => [m.ref, m.estado]));
  const r = resultadosCampana(envios ?? [], visitas ?? []);
  const faltan = (envios ?? []).filter((e) => !e.enviado_en && !estadoCola.has(e.id)).length;
  const automatico = !!configWhatsapp();

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <Link href="/app/marketing" className="app-volver"><ArrowLeft aria-hidden="true" /> Marketing</Link>
        <h1>{k.nombre}</h1>
        <p>{PUBLICOS[k.publico as Publico]} · para el {fechaLarga(k.enviar_en)}{k.descuento ? ` · cupón de ${k.descuento}% por ${k.dias} días` : ""}</p>
      </header>
      <div className="app-cifras">
        <div><span>Enviados</span><strong>{r.enviados} de {r.total}</strong></div>
        <div><span>Volvieron (30 días)</span><strong>{r.volvieron}</strong></div>
        <div><span>Compraron</span><strong>{colones(r.ventas)}</strong></div>
      </div>

      {automatico && faltan > 0 && (
        <section className="tarjeta" aria-labelledby="auto-titulo">
          <h2 id="auto-titulo">Mandarla sola</h2>
          <p>Sale por el WhatsApp de Deep a las {faltan} persona{faltan === 1 ? "" : "s"} que faltan{k.enviar_en > new Date().toISOString().slice(0, 10) ? `, el ${fechaLarga(k.enviar_en)} a las 9 a. m.` : ", ahora mismo"}.</p>
          <form action={enviarAutomatica}>
            <input type="hidden" name="id" value={k.id} />
            <button type="submit" className="btn btn-primary"><Send aria-hidden="true" /> Enviar por WhatsApp automático</button>
          </form>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="envios-titulo">
        <h2 id="envios-titulo">Mensajes ({envios?.length ?? 0})</h2>
        <ul className="app-lista">
          {(envios ?? []).map((e) => {
            const c = e.clientes as { nombre: string; telefono: string } | null;
            const enCola = estadoCola.get(e.id);
            return (
              <li key={e.id} className="app-tarea">
                <span><strong>{c?.nombre}</strong><span className="app-dato">{e.mensaje}</span></span>
                {enCola && !e.enviado_en ? <span className="app-etiqueta" data-mensaje={enCola}>{ESTADOS_MENSAJE[enCola]}</span>
                  : c && <EnviarUno id={e.id} nombre={c.nombre} telefono={c.telefono} mensaje={e.mensaje} enviado={!!e.enviado_en} />}
              </li>
            );
          })}
        </ul>
      </section>
      <Confirmar accion={borrarCampana} campos={{ id: k.id }} pregunta={`¿Borrar la campaña "${k.nombre}"? Los cupones que ya se dieron siguen valiendo.`} etiqueta={`Borrar la campaña ${k.nombre}`}>
        Borrar campaña
      </Confirmar>
    </MarcoApp>
  );
}
