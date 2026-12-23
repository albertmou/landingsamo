"use client";

import { useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { fechaLarga, colones } from "@/lib/motores/fechas";
import { audiencia, marcarEnviado, porPedirResena, prepararCampana, resultados, type Publicacion, type Publico } from "@/lib/motores/marketing";
import Marco, { Aviso, campo, Campo, Cargando } from "../_partes/Marco";
import { useNegocio } from "../_partes/useNegocio";
import { abrirWhatsapp } from "../_partes/whatsapp";

const publicos: Record<Publico, string> = {
  dormido: "Los que dejaron de venir",
  alejandose: "Los que vienen menos",
  frecuente: "Los frecuentes",
  nuevo: "Los nuevos",
  todos: "Todos",
};

const plantillas: { nombre: string; publico: Publico; texto: string; descuento: string }[] = [
  { nombre: "Te extrañamos", publico: "dormido", descuento: "15", texto: "Hola {nombre}, hace días no te vemos en {negocio}. Te guardamos {descuento} de descuento con el cupón {cupon}, hasta el {vence}." },
  { nombre: "Gracias por venir", publico: "frecuente", descuento: "10", texto: "Hola {nombre}, gracias por venir seguido a {negocio}. En tu próxima visita tenés {descuento} menos con el cupón {cupon}." },
  { nombre: "Aviso para todos", publico: "todos", descuento: "", texto: "Hola {nombre}, en {negocio} abrimos este feriado con el horario de siempre. ¡Te esperamos!" },
];

export default function MarketingDemoPage() {
  const { estado, elegir, cambiar, borrar } = useNegocio("soda");
  const [c, setC] = useState(plantillas[0]);
  const [aviso, setAviso] = useState<{ error?: string | null; bien?: string }>({});
  const [enlace, setEnlace] = useState("");
  const [pub, setPub] = useState<{ fecha: string; red: Publicacion["red"]; texto: string }>({ fecha: "", red: "Instagram", texto: "" });

  const marco = {
    demo: "marketing",
    titulo: "Escribilo una vez, que le llegue a cada quien",
    texto: "Elegí a quién le querés hablar y Deep prepara un mensaje para cada persona, con su nombre y su propio cupón. Después te dice quién volvió.",
    borrar,
    negocio: estado ? { tipo: estado.tipo, elegir: (t: typeof estado.tipo) => { elegir(t); setAviso({}); } } : undefined,
  };
  if (!estado) return <Marco {...marco}><Cargando /></Marco>;

  const { n, ahora } = estado;
  const hoy = ahora.fecha;
  const destino = audiencia(n.clientes, c.publico, hoy);
  const datos = { id: "previa", ...c, descuento: Number(c.descuento) || undefined };
  let previa = "";
  let problema: string | null = null;
  try {
    previa = prepararCampana(n.clientes, datos, n.nombre, hoy).campana.envios[0].mensaje;
  } catch (e) {
    problema = (e as Error).message;
  }
  const resenas = porPedirResena(n.clientes, hoy);
  const publicaciones = [...n.publicaciones].sort((a, b) => a.fecha.localeCompare(b.fecha));

  const crear = (e: React.FormEvent) => {
    e.preventDefault();
    const error = cambiar((x, a) => {
      const r = prepararCampana(x.clientes, { ...datos, id: crypto.randomUUID() }, x.nombre, a.fecha);
      return { ...x, clientes: r.clientes, campanas: [r.campana, ...x.campanas] };
    });
    setAviso(error ? { error } : { bien: "Mensajes listos. Envialos aquí abajo." });
  };

  const enviar = (campanaId: string, clienteId: string, mensaje: string) => {
    abrirWhatsapp(mensaje, n.clientes.find((x) => x.id === clienteId)?.telefono);
    cambiar((x, a) => ({ ...x, campanas: x.campanas.map((k) => (k.id === campanaId ? marcarEnviado(k, clienteId, a.fecha) : k)) }));
  };

  const pedirResena = (id: string) => {
    const quien = n.clientes.find((x) => x.id === id)!;
    abrirWhatsapp(`Hola ${quien.nombre.split(" ")[0]}, gracias por visitar ${n.nombre}. ¿Nos contás en Google cómo te fue? ${enlace.trim() || "[pegá aquí tu enlace de Google]"}`, quien.telefono);
    cambiar((x, a) => ({ ...x, clientes: x.clientes.map((y) => (y.id === id ? { ...y, resenaPedida: a.fecha } : y)) }));
  };

  const programar = (e: React.FormEvent) => {
    e.preventDefault();
    cambiar((x) => ({ ...x, publicaciones: [...x.publicaciones, { ...pub, texto: pub.texto.trim(), id: crypto.randomUUID(), hecha: false }] }));
    setPub({ ...pub, texto: "" });
  };

  return (
    <Marco {...marco}>
      <form onSubmit={crear} className="card p-5 sm:p-7 grid lg:grid-cols-2 gap-8">
        <div className="space-y-5">
          <h2 className="font-display text-[28px] leading-tight">Nueva campaña</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Empezar con una plantilla">
            {plantillas.map((p) => (
              <button key={p.nombre} type="button" className="chip" aria-pressed={c.texto === p.texto} onClick={() => { setC(p); setAviso({}); }}>
                {p.nombre}
              </button>
            ))}
          </div>
          <Campo nombre="Nombre de la campaña">
            <input className={campo} required maxLength={40} value={c.nombre} onChange={(e) => setC({ ...c, nombre: e.target.value })} />
          </Campo>
          <div className="grid sm:grid-cols-[1fr_130px] gap-4">
            <Campo nombre="¿A quién?">
              <select className={campo} value={c.publico} onChange={(e) => setC({ ...c, publico: e.target.value as Publico })}>
                {Object.entries(publicos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo nombre="Descuento (%)">
              <input className={campo} type="number" inputMode="numeric" min="1" max="100" value={c.descuento} onChange={(e) => setC({ ...c, descuento: e.target.value })} />
            </Campo>
          </div>
          <Campo nombre="Mensaje">
            <textarea className={campo} rows={5} required maxLength={600} value={c.texto} onChange={(e) => setC({ ...c, texto: e.target.value })} />
          </Campo>
          <p className="text-[14px] text-[var(--texto-2)]">Deep cambia {"{nombre}, {negocio}, {descuento}, {cupon} y {vence}"} por los datos de cada persona.</p>
        </div>
        <div className="space-y-5">
          <h3 className="font-display text-[22px]">Así le llega a {destino[0]?.nombre ?? "tu cliente"}</h3>
          <p className={`rounded-[var(--r2)] p-5 whitespace-pre-wrap break-words ${problema ? "bg-[var(--hueco)] text-[var(--texto-2)]" : "bg-[var(--cielo)]"}`}>{problema ?? previa}</p>
          <p>
            {destino.length === 1 ? "Va para 1 persona." : `Va para ${destino.length} personas.`} Solo cuentan quienes dieron permiso para recibir promociones.
          </p>
          <button className="btn btn-primary" disabled={!!problema} style={problema ? { opacity: 0.5 } : undefined}>Preparar los mensajes</button>
          <Aviso {...aviso} />
        </div>
      </form>

      {n.campanas.map((k) => {
        const r = resultados(k, n.clientes);
        return (
          <section key={k.id} className="card p-5 sm:p-7" aria-label={`Campaña ${k.nombre}`}>
            <h2 className="font-display text-[26px] leading-tight">{k.nombre}</h2>
            <p className="mt-1 text-[var(--texto-2)]">
              {r.enviados} de {k.envios.length} enviados. {r.volvieron === 1 ? "1 persona volvió" : `${r.volvieron} personas volvieron`}
              {r.ventas > 0 && ` y compraron ${colones(r.ventas)}`}.
            </p>
            <ul className="mt-3 divide-y divide-[var(--linea)]">
              {k.envios.map((x) => (
                <li key={x.clienteId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold">{n.clientes.find((y) => y.id === x.clienteId)?.nombre ?? "Cliente"}</span>
                  {x.enviado ? (
                    <span className="inline-flex items-center gap-2 text-[var(--bien)] font-semibold min-h-[44px]"><Check className="h-4 w-4" aria-hidden="true" /> Enviado</span>
                  ) : (
                    <button type="button" className="btn btn-sm" onClick={() => enviar(k.id, x.clienteId, x.mensaje)}>
                      <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar por WhatsApp
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section className="card p-5 sm:p-6 space-y-4" aria-labelledby="calendario">
          <h2 id="calendario" className="font-display text-[26px] leading-tight">Calendario de publicaciones</h2>
          <p className="text-[var(--texto-2)]">Anotá qué publicar y cuándo. El día que toca, sale en tu panel del día.</p>
          <ul className="divide-y divide-[var(--linea)]">
            {publicaciones.map((p) => (
              <li key={p.id} className="py-3">
                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--carreta)]"
                    checked={p.hecha}
                    onChange={() => cambiar((x) => ({ ...x, publicaciones: x.publicaciones.map((y) => (y.id === p.id ? { ...y, hecha: !y.hecha } : y)) }))}
                  />
                  <span>
                    <span className={`block ${p.hecha ? "line-through text-[var(--texto-2)]" : ""}`}>{p.texto}</span>
                    <span className="text-[14px] text-[var(--texto-2)]">{p.red}, {p.fecha === hoy ? "hoy" : fechaLarga(p.fecha)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <form onSubmit={programar} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Campo nombre="Día">
                <input className={campo} type="date" required min={hoy} value={pub.fecha} onChange={(e) => setPub({ ...pub, fecha: e.target.value })} />
              </Campo>
              <Campo nombre="Red">
                <select className={campo} value={pub.red} onChange={(e) => setPub({ ...pub, red: e.target.value as Publicacion["red"] })}>
                  <option>Instagram</option><option>Facebook</option><option>TikTok</option>
                </select>
              </Campo>
            </div>
            <Campo nombre="Texto">
              <textarea className={campo} rows={2} required maxLength={300} value={pub.texto} onChange={(e) => setPub({ ...pub, texto: e.target.value })} />
            </Campo>
            <button className="btn btn-sm">Agregar al calendario</button>
          </form>
        </section>

        <section className="card p-5 sm:p-6 space-y-4" aria-labelledby="resenas">
          <h2 id="resenas" className="font-display text-[26px] leading-tight">Pedir reseñas en Google</h2>
          <p className="text-[var(--texto-2)]">Quienes vinieron en los últimos 3 días. A cada persona se le pide una sola vez.</p>
          <Campo nombre="Tu enlace de reseñas (opcional)">
            <input className={campo} type="url" value={enlace} onChange={(e) => setEnlace(e.target.value)} />
          </Campo>
          {resenas.length === 0 && <p>No hay nadie pendiente.</p>}
          <ul className="divide-y divide-[var(--linea)]">
            {resenas.map((x) => (
              <li key={x.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <span className="font-semibold">{x.nombre}</span>
                <button type="button" className="btn btn-sm" onClick={() => pedirResena(x.id)}>
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> Pedir reseña
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Marco>
  );
}
