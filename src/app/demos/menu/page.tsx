"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import BotonTema from "@/app/components/marca/BotonTema";
import { ArrowLeft, Minus, Plus, MessageCircle, MapPin, Phone } from "lucide-react";
import { businessInfo, formatColones, menu } from "@/app/data/menu";
import { cargar, guardar } from "@/lib/motores/almacen";
import { normalizarTelefono } from "@/lib/motores/clientes";
import { momento } from "@/lib/motores/fechas";
import { recibirPedido } from "@/lib/motores/negocio";
import { crearPedido, mensajePedido } from "@/lib/motores/pedidos";
import { abrirWhatsapp } from "../_partes/whatsapp";

export default function MenuDemoPage() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pasos, setPasos] = useState<string[]>([]); // lo que cambió con el último pedido

  const items = useMemo(() => menu.flatMap((c) => c.items), []);
  const lines = items.filter((i) => cart[i.id]);
  const total = lines.reduce((sum, i) => sum + i.price * cart[i.id], 0);
  const count = lines.reduce((sum, i) => sum + cart[i.id], 0);

  const change = (id: string, delta: number) =>
    setCart((c) => {
      const next = Math.max(0, (c[id] ?? 0) + delta);
      const { [id]: _removed, ...rest } = c;
      return next === 0 ? rest : { ...rest, [id]: next };
    });

  const enviar = () => {
    const telefono = phone.trim() ? normalizarTelefono(phone) : "";
    if (telefono === null) return setError("El teléfono debe tener 8 dígitos.");
    const pedido = crearPedido(items, cart, { id: crypto.randomUUID(), nombre: name, telefono, notas: notes }, momento(new Date()));
    const negocio = recibirPedido(cargar("soda"), pedido);
    guardar("soda", negocio);
    // Sin número a propósito: con el de businessInfo, cualquier visitante de la demo
    // enviaría pedidos falsos al negocio real. WhatsApp deja elegir el contacto.
    abrirWhatsapp(mensajePedido(pedido, businessInfo.name));
    setPasos(negocio.sucesos[0].pasos);
    setError("");
    setCart({});
    setNotes("");
  };

  return (
    <div className="min-h-screen text-[var(--texto)]">
      <header className="sticky top-0 z-20 border-b border-[var(--linea)] bg-[var(--barra)] backdrop-blur px-6 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--texto-2)] hover:text-[var(--texto)]">
          <ArrowLeft className="h-4 w-4" /> Volver a Deep
        </Link>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Demo · menú digital</span>
          <BotonTema />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10 grid lg:grid-cols-[1fr_340px] gap-10">
        <div>
          <h1 className="font-display !font-extrabold text-[clamp(40px,7vw,64px)] leading-none tracking-[-0.02em]">{businessInfo.name}</h1>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--texto-2)]">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--detalle)]" /> {businessInfo.place}
            </span>
            <span className="inline-flex items-center gap-2">
              <Phone className="h-4 w-4 text-[var(--detalle)]" /> {businessInfo.phone}
            </span>
            <span>{businessInfo.note}</span>
          </p>

          <div className="mt-10 space-y-10">
            {menu.map((cat) => (
              <section key={cat.title}>
                <h2 className="section-title text-xl">{cat.title}</h2>
                <ul className="space-y-3">
                  {cat.items.map((item) => (
                    <li key={item.id} className="card p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.description && (
                          <p className="text-sm text-[var(--texto-2)]">{item.description}</p>
                        )}
                        <p className="mt-1 font-semibold tabular-nums text-[var(--detalle)]">
                          {formatColones(item.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {cart[item.id] ? (
                          <>
                            <button
                              aria-label={`Quitar ${item.name}`}
                              onClick={() => change(item.id, -1)}
                              className="h-11 w-11 grid place-items-center rounded-full border border-[var(--linea)] hover:border-[var(--accion)]"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-5 text-center font-semibold tabular-nums">{cart[item.id]}</span>
                          </>
                        ) : null}
                        <button
                          aria-label={`Agregar ${item.name}`}
                          onClick={() => change(item.id, 1)}
                          className="h-11 w-11 grid place-items-center rounded-full bg-[var(--accion)] text-white hover:bg-[var(--carreta-2)]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 h-fit card p-6 space-y-4">
          <h2 className="font-display text-[26px] leading-tight">Tu pedido</h2>
          {lines.length === 0 ? (
            <p className="text-sm text-[var(--texto-2)]">Agregá productos para armar tu pedido.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {lines.map((i) => (
                <li key={i.id} className="flex justify-between gap-4">
                  <span>
                    {cart[i.id]} × {i.name}
                  </span>
                  <span className="font-semibold tabular-nums">{formatColones(i.price * cart[i.id])}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-between border-t border-[var(--linea)] pt-4 font-medium">
            <span>Total</span>
            <span className="font-semibold tabular-nums text-[var(--detalle)]">{formatColones(total)}</span>
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tu nombre"
            aria-label="Tu nombre"
            autoComplete="name"
            className="w-full field p-3 rounded-xl text-sm"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Tu teléfono (opcional, suma un sello)"
            aria-label="Tu teléfono, opcional"
            autoComplete="tel"
            className="w-full field p-3 rounded-xl text-sm"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            aria-label="Notas del pedido"
            placeholder="Notas (salsa, sin ensalada, etc.)"
            className="w-full field p-3 rounded-xl text-sm"
          />
          <button
            type="button"
            disabled={!count}
            onClick={enviar}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl p-3 font-medium bg-[#25d366] text-black hover:brightness-110 disabled:bg-[var(--linea)] disabled:text-[var(--texto-2)] disabled:cursor-not-allowed"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> Enviar pedido por WhatsApp
          </button>
          <div role="status">
            {error && <p className="text-[15px] font-semibold text-[var(--accion-texto)]">{error}</p>}
            {pasos.length > 0 && (
              <div className="rounded-xl bg-[var(--cielo)] p-4 text-[15px]">
                <p className="font-semibold">Mientras tanto, en el negocio:</p>
                <ul className="mt-1 list-disc pl-5">
                  {pasos.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <Link href="/demos/panel" className="inline-flex items-center min-h-[44px] font-semibold underline underline-offset-4">
                  Verlo en el panel del día
                </Link>
              </div>
            )}
          </div>
          <p className="text-[13px] text-[var(--texto-2)]">
            Demo de Deep con el menú real de Soda 506. En la versión para clientes, el pedido llega
            directo al WhatsApp del negocio y los precios se cambian desde un panel.
          </p>
        </aside>
      </main>
    </div>
  );
}
