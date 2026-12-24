"use client";

import { useState } from "react";
import { CheckCircle2, MessageCircle, Minus, Plus } from "lucide-react";
import { pedirPublico } from "@/app/app/catalogo-acciones";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { MAX_POR_ARTICULO, mensajeDelPedido, porCategoria, totalCarrito, type ArticuloPublico, type LineaPedido } from "@/lib/negocio/catalogo";
import { colones } from "@/lib/motores/fechas";

type Hecho = { total: number; lineas: LineaPedido[]; nombre: string; notas: string };

export default function Pedir({ slug, negocio, telefono, articulos }: { slug: string; negocio: string; telefono: string | null; articulos: ArticuloPublico[] }) {
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const total = totalCarrito(articulos, carrito);
  const cuantos = Object.values(carrito).reduce((s, c) => s + c, 0);

  const cambiar = (id: string, d: number) => {
    setError("");
    setCarrito((c) => {
      const n = Math.max(0, Math.min(MAX_POR_ARTICULO, (c[id] ?? 0) + d));
      const { [id]: _fuera, ...resto } = c;
      return n ? { ...resto, [id]: n } : resto;
    });
  };

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nombre = String(f.get("nombre") ?? "").trim();
    const tel = String(f.get("telefono") ?? "").replace(/\D/g, "");
    if (!cuantos) return setError("Agregá al menos un producto.");
    if (!nombre) return setError("Escribí tu nombre para que sepan de quién es el pedido.");
    if (tel && tel.length !== 8) return setError("El teléfono debe tener 8 dígitos.");
    setEnviando(true);
    setError("");
    const notas = String(f.get("notas") ?? "");
    const r = await pedirPublico({ slug, nombre, telefono: tel, acepta: f.get("acepta") === "si", notas, carrito });
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    setHecho({ total: r.total, lineas: r.lineas, nombre, notas: notas.trim() });
    setCarrito({});
  };

  if (hecho) {
    const mensaje = mensajeDelPedido({ negocio, ...hecho });
    return (
      <section className="tarjeta" aria-live="polite">
        <h2 className="publico-listo"><CheckCircle2 aria-hidden="true" /> ¡Pedido enviado!</h2>
        <p className="lead">{negocio} ya lo recibió. Total: <strong>{colones(hecho.total)}</strong>.</p>
        {telefono && (
          <p>
            <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(mensaje, telefono)}>
              <MessageCircle aria-hidden="true" /> Avisar por WhatsApp
            </a>
          </p>
        )}
        <button type="button" className="btn btn-sm" onClick={() => setHecho(null)}>Hacer otro pedido</button>
      </section>
    );
  }

  return (
    <form onSubmit={enviar} className="publico-pedir" noValidate>
      {porCategoria(articulos).map(([categoria, items]) => (
        <section key={categoria} className="tarjeta" aria-labelledby={`cat-${categoria}`}>
          <h2 id={`cat-${categoria}`}>{categoria}</h2>
          <ul className="app-lista">
            {items.map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.nombre}</strong>
                  {a.descripcion && <span className="app-dato">{a.descripcion}</span>}
                  <span className="app-monto-chico">{colones(a.precio)}</span>
                </span>
                <span className="publico-cantidad">
                  {carrito[a.id] ? (
                    <>
                      <button type="button" className="redondo" aria-label={`Quitar un ${a.nombre}`} onClick={() => cambiar(a.id, -1)}><Minus aria-hidden="true" /></button>
                      <span aria-live="polite">{carrito[a.id]}</span>
                    </>
                  ) : null}
                  <button type="button" className="redondo lleno" aria-label={`Agregar un ${a.nombre}`} onClick={() => cambiar(a.id, 1)}><Plus aria-hidden="true" /></button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="tarjeta" aria-labelledby="datos-titulo">
        <h2 id="datos-titulo">Tus datos</h2>
        <div className="hoja app-formulario">
          <div className="par">
            <div>
              <label htmlFor="p-nombre">Tu nombre</label>
              <input id="p-nombre" name="nombre" autoComplete="name" required />
            </div>
            <div>
              <label htmlFor="p-telefono">WhatsApp (opcional)</label>
              <input id="p-telefono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" placeholder="8888-8888" />
            </div>
          </div>
          <div>
            <label htmlFor="p-notas">Notas (opcional)</label>
            <textarea id="p-notas" name="notas" rows={2} maxLength={300} placeholder="Sin cebolla, para llevar…" />
          </div>
          <label className="app-check">
            <input type="checkbox" name="acepta" value="si" />
            <span>Quiero recibir promociones de {negocio} por WhatsApp</span>
          </label>
        </div>
      </section>

      <div className="publico-barra">
        <span>{cuantos ? `${cuantos} producto${cuantos === 1 ? "" : "s"} · ${colones(total)}` : "Tu pedido está vacío"}</span>
        {error && <p className="falta" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Enviando…" : "Enviar pedido"}</button>
      </div>
    </form>
  );
}
