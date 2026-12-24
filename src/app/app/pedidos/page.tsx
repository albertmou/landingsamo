import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { ESTADOS, type EstadoPedido, type LineaPedido } from "@/lib/negocio/catalogo";
import { hoyCR } from "@/lib/negocio/caja";
import { colones } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { avanzarPedido, cancelarPedido } from "../catalogo-acciones";
import Refrescar from "./Refrescar";

export const metadata: Metadata = { title: "Pedidos", robots: { index: false } };

const hora = (h: string) => {
  const [hh, mm] = h.split(":").map(Number);
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "a. m." : "p. m."}`;
};

export default async function PedidosPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/pedidos");
  if (!actual) redirect("/app");

  const hoy = hoyCR();
  const [{ data: activos }, { data: cerrados }] = await Promise.all([
    supabase.from("pedidos").select("*").eq("negocio_id", actual.id).in("estado", ["nuevo", "preparando", "listo"]).order("creado_en"),
    supabase.from("pedidos").select("id, nombre, hora, total, estado").eq("negocio_id", actual.id).in("estado", ["entregado", "cancelado"]).eq("fecha", hoy).order("creado_en", { ascending: false }),
  ]);
  const entregadoHoy = (cerrados ?? []).filter((p) => p.estado === "entregado").reduce((s, p) => s + Number(p.total), 0);

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <Refrescar />
      <header className="app-titulo">
        <h1>Pedidos</h1>
        <p>Se actualiza solo. Al aceptar un pedido, la venta entra a la caja y se descuenta del inventario.</p>
      </header>

      <section aria-labelledby="activos-titulo" className="app-pedidos">
        <h2 id="activos-titulo" className="sr-only">Pedidos en curso</h2>
        {!activos?.length ? (
          <div className="tarjeta">
            <p>No hay pedidos en curso. Compartí el link de tu <Link href="/app/catalogo">catálogo</Link> para recibir pedidos.</p>
          </div>
        ) : (
          activos.map((p) => {
            const estado = p.estado as EstadoPedido;
            const lineas = p.lineas as unknown as LineaPedido[];
            return (
              <article key={p.id} className="tarjeta app-pedido" data-estado={estado}>
                <header className="app-fila">
                  <h3>{p.nombre}</h3>
                  <span className="app-etiqueta" data-estado={estado}>{ESTADOS[estado].nombre}</span>
                </header>
                <p className="app-dato">{hora(p.hora)}{p.telefono ? ` · ${p.telefono}` : ""}</p>
                <ul className="app-lineas">
                  {lineas.map((l, i) => <li key={i}><span>{l.cantidad} × {l.nombre}</span><span>{colones(l.cantidad * l.precio)}</span></li>)}
                </ul>
                {p.notas && <p className="app-notas">Notas: {p.notas}</p>}
                <p className="app-total"><span>Total</span><strong>{colones(Number(p.total))}</strong></p>
                <div className="botones">
                  {ESTADOS[estado].accion && (
                    <form action={avanzarPedido}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="btn btn-primary btn-sm">{ESTADOS[estado].accion}</button>
                    </form>
                  )}
                  {p.telefono && (
                    <a className="btn btn-sm" target="_blank" rel="noopener noreferrer"
                      href={enlaceWhatsapp(`Hola ${p.nombre}, te escribimos de ${actual.nombre} por tu pedido.`, p.telefono)}>
                      <MessageCircle aria-hidden="true" /> Escribirle
                    </a>
                  )}
                  <Confirmar accion={cancelarPedido} campos={{ id: p.id }} etiqueta={`Cancelar el pedido de ${p.nombre}`}
                    pregunta={estado === "nuevo" ? `¿Cancelar el pedido de ${p.nombre}?` : `¿Cancelar el pedido de ${p.nombre}? La venta sale de la caja y el inventario vuelve a como estaba.`}>
                    Cancelar
                  </Confirmar>
                </div>
              </article>
            );
          })
        )}
      </section>

      {(cerrados ?? []).length > 0 && (
        <section className="tarjeta" aria-labelledby="hoy-titulo">
          <h2 id="hoy-titulo">Hoy</h2>
          <p className="app-dato">Entregado hoy: {colones(entregadoHoy)}</p>
          <ul className="app-lista">
            {(cerrados ?? []).map((p) => (
              <li key={p.id}>
                <span><strong>{p.nombre}</strong><span className="app-dato">{hora(p.hora)} · {ESTADOS[p.estado as EstadoPedido].nombre}</span></span>
                <span className="app-monto">{colones(Number(p.total))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </MarcoApp>
  );
}
