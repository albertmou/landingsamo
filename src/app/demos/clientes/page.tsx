"use client";

import { useState } from "react";
import { Gift } from "lucide-react";
import { canjearPremio, darCupon, ficha, normalizarTelefono, SELLOS_META, verTelefono, type Cliente, type Segmento } from "@/lib/motores/clientes";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { venderA } from "@/lib/motores/negocio";
import Rueda from "@/app/components/marca/Rueda";
import Marco, { Aviso, campo, Campo, Cargando } from "../_partes/Marco";
import { useNegocio } from "../_partes/useNegocio";

const grupos: Record<Segmento, string> = {
  frecuente: "Frecuentes",
  nuevo: "Nuevos",
  alejandose: "Vienen menos",
  dormido: "Dejaron de venir",
};
const uno: Record<Segmento, string> = { frecuente: "Frecuente", nuevo: "Cliente nuevo", alejandose: "Viene menos", dormido: "Dejó de venir" };

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function ClientesDemoPage() {
  const { estado, elegir, cambiar, borrar } = useNegocio("soda");
  const [grupo, setGrupo] = useState<Segmento | "todos">("todos");
  const [busca, setBusca] = useState("");
  const [elegido, setElegido] = useState<string | null>(null);
  const [monto, setMonto] = useState("");
  const [codigo, setCodigo] = useState("");
  const [nuevo, setNuevo] = useState({ nombre: "", telefono: "", acepta: false });
  const [aviso, setAviso] = useState<{ error?: string | null; bien?: string }>({});
  const [avisoNuevo, setAvisoNuevo] = useState<string | null>(null);

  const marco = {
    demo: "clientes",
    titulo: "Sabé quién vuelve y quién no",
    texto: "Cada pedido, cita o venta suma al historial del cliente. Deep nota quién viene seguido, quién se está alejando y a quién le toca premio.",
    borrar,
    negocio: estado
      ? { tipo: estado.tipo, elegir: (t: typeof estado.tipo) => { elegir(t); setElegido(null); setAviso({}); } }
      : undefined,
  };
  if (!estado) return <Marco {...marco}><Cargando /></Marco>;

  const { n, ahora } = estado;
  const hoy = ahora.fecha;
  const fichas = new Map(n.clientes.map((c) => [c.id, ficha(c, hoy)]));
  const lista = n.clientes.filter(
    (c) =>
      (grupo === "todos" || fichas.get(c.id)!.segmento === grupo) &&
      (sinTildes(c.nombre).includes(sinTildes(busca.trim())) || (/\d/.test(busca) && c.telefono.includes(busca.replace(/\D/g, "")))),
  );
  const c = n.clientes.find((x) => x.id === elegido) ?? lista[0];
  const f = c && fichas.get(c.id)!;

  const editar = (fn: (c: Cliente) => Cliente, bien: string) => {
    const error = cambiar((x) => ({ ...x, clientes: x.clientes.map((y) => (y.id === c.id ? fn(y) : y)) }));
    setAviso(error ? { error } : { bien });
  };
  const elegirCliente = (id: string) => { setElegido(id); setAviso({}); setCodigo(""); setMonto(""); };

  const vender = (e: React.FormEvent) => {
    e.preventDefault();
    const error = cambiar((x, a) => venderA(x, c.id, { id: crypto.randomUUID(), monto: Number(monto), detalle: "", codigo }, a));
    setAviso(error ? { error } : { bien: "Venta anotada en la caja y sello sumado." });
    if (!error) { setMonto(""); setCodigo(""); }
  };

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    const telefono = normalizarTelefono(nuevo.telefono);
    if (!telefono) return setAvisoNuevo("El teléfono debe tener 8 dígitos.");
    const id = `c-${telefono}`;
    const error = cambiar((x) => {
      if (x.clientes.some((y) => y.telefono === telefono)) throw new Error("Ya hay un cliente con ese teléfono.");
      return { ...x, clientes: [{ id, nombre: nuevo.nombre.trim(), telefono, acepta: nuevo.acepta, visitas: [], sellosUsados: 0, cupones: [] }, ...x.clientes] };
    });
    setAvisoNuevo(error);
    if (error) return;
    setNuevo({ nombre: "", telefono: "", acepta: false });
    setGrupo("todos");
    setBusca("");
    elegirCliente(id);
  };

  return (
    <Marco {...marco}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar clientes">
        {(["todos", ...Object.keys(grupos)] as (Segmento | "todos")[]).map((g) => (
          <button key={g} type="button" className="chip" aria-pressed={grupo === g} onClick={() => { setGrupo(g); setElegido(null); setAviso({}); }}>
            {g === "todos" ? "Todos" : grupos[g]}{" "}
            <span className="tabular-nums">{g === "todos" ? n.clientes.length : n.clientes.filter((x) => fichas.get(x.id)!.segmento === g).length}</span>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 items-start">
        <section aria-label="Lista de clientes" className="space-y-4">
          <Campo nombre="Buscar por nombre o teléfono">
            <input type="search" className={campo} value={busca} onChange={(e) => { setBusca(e.target.value); setElegido(null); }} />
          </Campo>
          {lista.length === 0 && <p className="text-[var(--texto-2)]">No hay clientes en esta búsqueda.</p>}
          <ul className="card divide-y divide-[var(--linea)] overflow-hidden empty:hidden">
            {lista.map((x) => {
              const y = fichas.get(x.id)!;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    aria-pressed={x === c}
                    onClick={() => elegirCliente(x.id)}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--velo)] aria-pressed:bg-[var(--cielo)]"
                  >
                    <span>
                      <span className="block font-semibold">{x.nombre}</span>
                      <span className="block text-[14px] text-[var(--texto-2)]">
                        {y.diasSinVenir == null ? "Sin visitas todavía" : y.diasSinVenir === 0 ? "Vino hoy" : `Vino hace ${y.diasSinVenir} ${y.diasSinVenir === 1 ? "día" : "días"}`}
                      </span>
                    </span>
                    {y.premio && <Gift className="h-5 w-5 text-[var(--accion-texto)]" aria-label="Tiene premio" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <details className="card p-4">
            <summary className="font-semibold cursor-pointer min-h-[44px] flex items-center underline underline-offset-4">Agregar un cliente</summary>
            <form onSubmit={agregar} className="mt-3 space-y-4">
              <Campo nombre="Nombre">
                <input className={campo} required maxLength={60} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
              </Campo>
              <Campo nombre="Teléfono">
                <input className={campo} type="tel" required value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} />
              </Campo>
              <label className="flex items-center gap-3 min-h-[44px]">
                <input type="checkbox" className="h-5 w-5 accent-[var(--carreta)]" checked={nuevo.acepta} onChange={(e) => setNuevo({ ...nuevo, acepta: e.target.checked })} />
                Dio permiso para recibir promociones
              </label>
              <button className="btn btn-sm">Agregar cliente</button>
              <Aviso error={avisoNuevo} />
            </form>
          </details>
        </section>

        {c && f && (
          <section className="card p-5 sm:p-7 space-y-6" aria-labelledby="ficha">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="ficha" className="font-display text-[32px] leading-tight">{c.nombre}</h2>
                <p className="text-[var(--texto-2)] tabular-nums">{verTelefono(c.telefono)}</p>
              </div>
              <p className="font-semibold">{f.visitas ? uno[f.segmento] : "Sin visitas"}</p>
            </div>
            <dl className="grid grid-cols-3 gap-4">
              {[["Visitas", String(f.visitas)], ["Ha gastado", colones(f.gastado)], ["Viene cada", f.cadaCuanto ? `${Math.max(1, Math.round(f.cadaCuanto))} días` : "—"]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[14px] text-[var(--texto-2)]">{k}</dt>
                  <dd className="font-semibold tabular-nums text-xl">{v}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h3 className="font-semibold">Tarjeta de lealtad</h3>
              <p className="text-[15px] text-[var(--texto-2)]">Una rueda por visita. Al juntar {SELLOS_META}, hay premio.</p>
              <div className="mt-3 grid grid-cols-4 sm:grid-cols-8 gap-3 max-w-md" role="img" aria-label={`${Math.min(f.sellos, SELLOS_META)} de ${SELLOS_META} sellos`}>
                {Array.from({ length: SELLOS_META }, (_, i) =>
                  i < f.sellos ? <Rueda key={i} nombre={`${n.nombre} ${i}`} /> : <span key={i} className="aspect-square rounded-full border-2 border-dashed border-[var(--control)]" />,
                )}
              </div>
              {f.premio && (
                <button type="button" className="btn btn-primary btn-sm mt-4" onClick={() => editar(canjearPremio, "Premio entregado. La tarjeta empieza de nuevo.")}>
                  <Gift className="h-4 w-4" aria-hidden="true" /> Entregar el premio
                </button>
              )}
            </div>

            <form onSubmit={vender} className="space-y-3">
              <h3 className="font-semibold">Anotar una compra</h3>
              <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <Campo nombre="Monto (₡)">
                  <input className={campo} type="number" inputMode="numeric" min="1" required value={monto} onChange={(e) => setMonto(e.target.value)} />
                </Campo>
                <Campo nombre="Cupón (opcional)">
                  <input className={campo} value={codigo} onChange={(e) => setCodigo(e.target.value)} autoCapitalize="characters" />
                </Campo>
                <button className="btn">Anotar</button>
              </div>
              <Aviso {...aviso} />
            </form>

            <div>
              <h3 className="font-semibold">Cupones</h3>
              {c.cupones.length === 0 ? (
                <p className="text-[15px] text-[var(--texto-2)]">No tiene cupones.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--linea)]">
                  {c.cupones.map((k) => (
                    <li key={k.codigo} className="py-2 flex flex-wrap justify-between gap-x-4">
                      <span><b>{k.codigo}</b> · {k.descuento}% · {k.motivo}</span>
                      <span className="text-[15px] text-[var(--texto-2)]">
                        {k.usado ? "Usado" : k.vence < hoy ? "Vencido" : `Vale hasta el ${fechaLarga(k.vence)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="btn btn-sm mt-3" onClick={() => editar((x) => darCupon(x, { motivo: "Gracias", descuento: 10, dias: 30 }, hoy).cliente, "Tiene un cupón de 10% por 30 días.")}>
                Dar cupón de 10%
              </button>
            </div>

            <label className="flex items-center gap-3 min-h-[44px]">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--carreta)]"
                checked={c.acepta}
                onChange={(e) => { const acepta = e.target.checked; editar((x) => ({ ...x, acepta }), acepta ? "Ahora puede recibir promociones." : "Ya no recibirá promociones."); }}
              />
              Dio permiso para recibir promociones
            </label>

            {c.visitas.length > 0 && (
              <div>
                <h3 className="font-semibold">Últimas visitas</h3>
                <ul className="mt-2 divide-y divide-[var(--linea)]">
                  {[...c.visitas].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5).map((v) => (
                    <li key={v.ref} className="py-2 flex justify-between gap-4">
                      <span>{v.detalle}<span className="block text-[14px] text-[var(--texto-2)]">{fechaLarga(v.fecha)}</span></span>
                      <span className="font-semibold tabular-nums">{colones(v.monto)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </Marco>
  );
}
