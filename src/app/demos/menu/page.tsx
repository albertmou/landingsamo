"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import BotonTema from "@/app/components/marca/BotonTema";
import { ArrowLeft, Minus, Plus, MessageCircle, MapPin, Phone } from "lucide-react";
import { businessInfo, formatColones, menu } from "@/app/data/menu";

export default function MenuDemoPage() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");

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

  const message = [
    `Hola ${businessInfo.name}, quiero hacer un pedido:`,
    ...lines.map((i) => `- ${cart[i.id]} x ${i.name} (${formatColones(i.price * cart[i.id])})`),
    `Total: ${formatColones(total)}`,
    name ? `A nombre de: ${name}` : "",
    notes ? `Notas: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // Sin número a propósito: si se usara businessInfo.phone, cualquier visitante de la
  // demo enviaría pedidos falsos al negocio real. WhatsApp deja elegir el contacto.
  // En producción se fija al número del negocio: https://wa.me/506XXXXXXXX?text=...
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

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
            className="w-full field p-3 rounded-xl text-sm"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Notas (salsa, sin ensalada, etc.)"
            className="w-full field p-3 rounded-xl text-sm"
          />
          {count ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl p-3 font-medium bg-[#25d366] text-black hover:brightness-110"
            >
              <MessageCircle className="h-5 w-5" /> Enviar pedido por WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl p-3 font-medium bg-[var(--linea)] text-[var(--texto-2)] cursor-not-allowed"
            >
              <MessageCircle className="h-5 w-5" /> Enviar pedido por WhatsApp
            </button>
          )}
          <p className="text-[13px] text-[var(--texto-2)]">
            Demo de Deep con el menú real de Soda 506. En la versión para clientes, el pedido llega
            directo al WhatsApp del negocio y los precios se cambian desde un panel.
          </p>
        </aside>
      </main>
    </div>
  );
}
