"use client";

import { useActionState, useRef, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { rellenar } from "@/lib/motores/marketing";
import { fechaLarga, sumarDias } from "@/lib/motores/fechas";
import { PUBLICOS, VARIABLES, type Publico } from "@/lib/negocio/marketing";
import { crearCampana, type Estado } from "../marketing-acciones";

const EJEMPLO = "Hola {nombre}, en {negocio} te extrañamos. Te guardamos {descuento} de descuento con el cupón {cupon}, hasta el {vence}. ¡Te esperamos!";

export default function CampanaForm({ conteos, negocio, hoy }: { conteos: Record<Publico, number>; negocio: string; hoy: string }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(crearCampana, {});
  const [texto, setTexto] = useState(EJEMPLO);
  const [descuento, setDescuento] = useState("10");
  const [dias, setDias] = useState("15");
  const caja = useRef<HTMLTextAreaElement>(null);
  const marca = (c: string) => ({ "aria-invalid": estado.errores?.[c] ? true : undefined, "aria-describedby": estado.errores?.[c] ? `k-${c}-falta` : undefined });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`k-${c}-falta`}>{estado.errores[c]}</p>;
  const meter = (v: string) => {
    const t = caja.current;
    const i = t?.selectionStart ?? texto.length;
    setTexto(texto.slice(0, i) + `{${v}}` + texto.slice(t?.selectionEnd ?? i));
  };
  const muestra = rellenar(texto, { nombre: "Ana", negocio, cupon: "VUE7K2P", descuento: descuento ? `${descuento}%` : "", vence: fechaLarga(sumarDias(hoy, Number(dias) || 15)) });

  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate>
      <div className="par">
        <div>
          <label htmlFor="k-nombre">Nombre de la campaña</label>
          <input id="k-nombre" name="nombre" placeholder="Te extrañamos" {...marca("nombre")} />
          {falta("nombre")}
        </div>
        <div>
          <label htmlFor="k-publico">¿A quién?</label>
          <select id="k-publico" name="publico" defaultValue="dormido" {...marca("publico")}>
            {(Object.keys(PUBLICOS) as Publico[]).map((p) => <option key={p} value={p}>{PUBLICOS[p]} ({conteos[p]})</option>)}
          </select>
          {falta("publico")}
        </div>
      </div>
      <div>
        <label htmlFor="k-texto">Mensaje</label>
        <textarea id="k-texto" name="texto" ref={caja} rows={4} maxLength={700} value={texto} onChange={(e) => setTexto(e.target.value)} {...marca("texto")} />
        <div className="app-variables" aria-label="Insertar un dato">
          {VARIABLES.map((v) => <button key={v} type="button" className="btn btn-sm" onClick={() => meter(v)}>{`{${v}}`}</button>)}
        </div>
        {falta("texto")}
      </div>
      <div className="par">
        <div>
          <label htmlFor="k-descuento">Descuento del cupón (%)</label>
          <input id="k-descuento" name="descuento" inputMode="numeric" value={descuento} onChange={(e) => setDescuento(e.target.value)} placeholder="Sin cupón" {...marca("descuento")} />
          {falta("descuento")}
        </div>
        <div>
          <label htmlFor="k-dias">Vale por (días)</label>
          <input id="k-dias" name="dias" inputMode="numeric" value={dias} onChange={(e) => setDias(e.target.value)} {...marca("dias")} />
          {falta("dias")}
        </div>
      </div>
      <div>
        <label htmlFor="k-enviar">Día de envío</label>
        <input id="k-enviar" name="enviar_en" type="date" min={hoy} defaultValue={hoy} {...marca("enviar_en")} />
        {falta("enviar_en")}
      </div>
      <div className="app-muestra" aria-live="polite">
        <span className="app-dato">Así lo va a ver Ana:</span>
        <p>{muestra}</p>
      </div>
      <p className="app-dato">Solo les llega a quienes aceptaron recibir promociones. Cada persona recibe su propio cupón.</p>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Preparando…" : "Preparar campaña"}</button>
    </form>
  );
}
