"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { menu } from "@/app/data/menu";
import { colones, hora12 } from "@/lib/motores/fechas";
import { avanzarPedido, cancelarPedido, cierreDelDia, hacerTarea, recibirPedido, tareasDelDia, type Tarea } from "@/lib/motores/negocio";
import { crearPedido, siguienteEstado, type EstadoPedido } from "@/lib/motores/pedidos";
import Marco, { Cargando, Dato } from "../_partes/Marco";
import { useNegocio } from "../_partes/useNegocio";
import { abrirWhatsapp } from "../_partes/whatsapp";

const avanzar: Partial<Record<EstadoPedido, string>> = { preparando: "Empezar a preparar", listo: "Ya está listo", entregado: "Entregado" };
const nombreEstado: Record<EstadoPedido, string> = { nuevo: "Nuevo", preparando: "Preparando", listo: "Listo", entregado: "Entregado", cancelado: "Cancelado" };
const platos = menu.flatMap((x) => x.items);

export default function PanelDemoPage() {
  const { estado, elegir, cambiar, borrar } = useNegocio("soda");
  const [ultimo, setUltimo] = useState("");

  const marco = {
    demo: "panel",
    titulo: "Todo el negocio en una pantalla",
    texto: "Aquí se juntan las seis herramientas. Hacé que entre un pedido y mirá qué cambia en la caja, el inventario y los clientes.",
    borrar,
    negocio: estado ? { tipo: estado.tipo, elegir: (t: typeof estado.tipo) => { elegir(t); setUltimo(""); } } : undefined,
  };
  if (!estado) return <Marco {...marco}><Cargando /></Marco>;

  const { n, ahora, tipo } = estado;
  const hoy = ahora.fecha;
  const cierre = cierreDelDia(n, hoy);
  const tareas = tareasDelDia(n, hoy);
  const enCurso = n.pedidos.filter((p) => p.estado !== "entregado" && p.estado !== "cancelado");

  const simular = () =>
    cambiar((x, a) => {
      const quien = x.clientes[Math.floor(Math.random() * x.clientes.length)];
      const carrito: Record<string, number> = {};
      for (let i = 0; i < 2; i++) {
        const id = platos[Math.floor(Math.random() * platos.length)].id;
        carrito[id] = (carrito[id] ?? 0) + 1 + Math.floor(Math.random() * 2);
      }
      const p = crearPedido(platos, carrito, { id: crypto.randomUUID(), nombre: quien.nombre, telefono: quien.telefono, notas: "" }, a);
      const sig = recibirPedido(x, p);
      setUltimo(`${sig.sucesos[0].titulo}. ${sig.sucesos[0].pasos.join(". ")}.`);
      return sig;
    });

  const resolver = (t: Tarea) => {
    if (t.mensaje) {
      const telefono = t.tipo === "cita" ? n.citas.find((c) => c.id === t.ref)?.telefono : n.clientes.find((c) => c.id === t.ref)?.telefono;
      abrirWhatsapp(t.mensaje, telefono);
    }
    cambiar((x, a) => hacerTarea(x, t, a.fecha));
  };

  return (
    <Marco {...marco}>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumen de hoy">
        <Dato nombre="Ventas de hoy" valor={colones(cierre.ventas)} />
        <Dato nombre="Gastos de hoy" valor={colones(cierre.gastos)} />
        <Dato nombre="Queda" valor={colones(cierre.queda)} />
        {tipo === "soda" ? <Dato nombre="Pedidos" valor={String(cierre.pedidos)} /> : <Dato nombre="Citas atendidas" valor={String(cierre.citas)} />}
      </section>

      <div className="flex flex-wrap gap-3">
        {tipo === "soda" ? (
          <>
            <button type="button" className="btn btn-primary" onClick={simular}>Que entre un pedido</button>
            <Link href="/demos/menu" className="btn">Hacerlo yo desde el menú</Link>
          </>
        ) : (
          <Link href="/demos/citas" className="btn btn-primary">Ir a la agenda</Link>
        )}
        <button type="button" className="btn" onClick={() => abrirWhatsapp(cierre.mensaje)}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviarme el cierre
        </button>
      </div>
      <p role="status" className="sr-only">{ultimo}</p>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className="card p-5 sm:p-6" aria-labelledby="tareas">
          <h2 id="tareas" className="font-display text-[28px] leading-tight">Para hacer hoy</h2>
          {tareas.length === 0 ? (
            <p className="mt-3 text-[var(--bien)] font-semibold">No queda nada pendiente.</p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--linea)]">
              {tareas.map((t) => (
                <li key={t.id} className="py-4">
                  <p className="font-semibold">{t.titulo}</p>
                  <p className="text-[15px] text-[var(--texto-2)]">{t.detalle}</p>
                  {t.mensaje && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-[15px] min-h-[44px] flex items-center underline underline-offset-4">Ver el mensaje</summary>
                      <p className="rounded-xl bg-[var(--cielo)] p-4 whitespace-pre-wrap text-[15px]">{t.mensaje}</p>
                    </details>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-sm" onClick={() => resolver(t)}>
                      {t.mensaje ? <><MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar por WhatsApp</> : "Ya lo publiqué"}
                    </button>
                    {t.tipo === "compra" && <Link href="/demos/inventario" className="chip inline-flex items-center">Ya llegó la factura</Link>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          {tipo === "soda" && (
            <section className="card p-5 sm:p-6" aria-labelledby="pedidos">
              <h2 id="pedidos" className="font-display text-[28px] leading-tight">Pedidos en curso</h2>
              {enCurso.length === 0 ? (
                <p className="mt-3 text-[var(--texto-2)]">Todavía no hay pedidos. Tocá «Que entre un pedido».</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--linea)]">
                  {enCurso.map((p) => (
                    <li key={p.id} className="py-4">
                      <div className="flex justify-between gap-4">
                        <p className="font-semibold">{p.nombre} · <span className="tabular-nums">{colones(p.total)}</span></p>
                        <p className="text-[15px] text-[var(--texto-2)]">{nombreEstado[p.estado]}</p>
                      </div>
                      <p className="text-[15px] text-[var(--texto-2)]">{p.lineas.map((l) => `${l.cantidad} ${l.nombre}`).join(", ")}</p>
                      {p.notas && <p className="text-[15px]">Notas: {p.notas}</p>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className="chip" onClick={() => cambiar((x) => avanzarPedido(x, p.id))}>{avanzar[siguienteEstado(p)!]}</button>
                        <button type="button" className="chip" onClick={() => cambiar((x, a) => cancelarPedido(x, p.id, a))}>Cancelar</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className="card p-5 sm:p-6" aria-labelledby="solo">
            <h2 id="solo" className="font-display text-[28px] leading-tight">Lo que Deep hizo solo</h2>
            {n.sucesos.length === 0 ? (
              <p className="mt-3 text-[var(--texto-2)]">Cuando entre un pedido o atendás una cita, aquí vas a ver qué se actualizó.</p>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--linea)]">
                {n.sucesos.slice(0, 6).map((s) => (
                  <li key={s.id} className="py-4">
                    <p className="font-semibold">{s.titulo} <span className="font-normal text-[15px] text-[var(--texto-2)]">{s.cuando.fecha === hoy ? hora12(s.cuando.hora) : s.cuando.fecha}</span></p>
                    <ul className="mt-1 list-disc pl-5 text-[15px] text-[var(--texto-2)]">
                      {s.pasos.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <nav aria-label="Otras demos" className="flex flex-wrap gap-x-6 gap-y-2">
        {(tipo === "soda" ? [["/demos/caja", "Ver la caja"], ["/demos/inventario", "Ver el inventario"]] : [["/demos/citas", "Ver las citas"]])
          .concat([["/demos/clientes", "Ver los clientes"], ["/demos/marketing", "Hacer una campaña"]])
          .map(([href, texto]) => (
            <Link key={href} href={href} className="inline-flex items-center gap-2 min-h-[44px] font-semibold hover:text-[var(--accion-texto)]">
              {texto} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ))}
      </nav>
    </Marco>
  );
}
