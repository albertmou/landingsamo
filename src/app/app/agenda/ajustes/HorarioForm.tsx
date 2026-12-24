"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { DIAS, DIAS_ORDEN, type FilaHorario } from "@/lib/negocio/agenda";
import { guardarHorario, type Estado } from "../../agenda-acciones";

// Una fila por día: abierto o cerrado, y hasta dos tramos (por ejemplo, mañana y tarde).
export default function HorarioForm({ filas, esDueno }: { filas: FilaHorario[]; esDueno: boolean }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(guardarHorario, {});
  const tramos = (d: number) => filas.filter((f) => f.dia === d).sort((a, b) => a.abre.localeCompare(b.abre));
  const [abiertos, setAbiertos] = useState(() => new Set(DIAS_ORDEN.filter((d) => tramos(d).length)));
  const [dobles, setDobles] = useState(() => new Set(DIAS_ORDEN.filter((d) => tramos(d).length > 1)));
  const alternar = (set: Set<number>, fijar: (s: Set<number>) => void, d: number) => { const n = new Set(set); if (n.has(d)) n.delete(d); else n.add(d); fijar(n); };
  const h = (v?: string) => v?.slice(0, 5) ?? "";

  return (
    <form className="app-horario" noValidate onSubmit={enviarSinReiniciar(accion)}>
      <fieldset disabled={!esDueno}>
        <legend className="sr-only">Horario de atención</legend>
        {DIAS_ORDEN.map((d) => {
          const [t1, t2] = tramos(d);
          const abierto = abiertos.has(d);
          const error = estado.errores?.[`dia-${d}`];
          return (
            <div key={d} className="app-horario-dia" aria-invalid={error ? true : undefined}>
              {abierto && <input type="hidden" name={`abierto-${d}`} value="si" />}
              <label className="app-check">
                <input type="checkbox" checked={abierto} onChange={() => alternar(abiertos, setAbiertos, d)} />
                <span>{DIAS[d]}</span>
              </label>
              {abierto ? (
                <div className="app-horario-tramos">
                  <span className="app-horario-tramo">
                    <input type="time" name={`abre-${d}`} defaultValue={h(t1?.abre) || "08:00"} aria-label={`${DIAS[d]}: abre`} />
                    <span aria-hidden="true">a</span>
                    <input type="time" name={`cierra-${d}`} defaultValue={h(t1?.cierra) || "17:00"} aria-label={`${DIAS[d]}: cierra`} />
                  </span>
                  {dobles.has(d) ? (
                    <span className="app-horario-tramo">
                      <input type="time" name={`abre2-${d}`} defaultValue={h(t2?.abre) || "14:00"} aria-label={`${DIAS[d]}: abre de nuevo`} />
                      <span aria-hidden="true">a</span>
                      <input type="time" name={`cierra2-${d}`} defaultValue={h(t2?.cierra) || "18:00"} aria-label={`${DIAS[d]}: cierra de nuevo`} />
                      <button type="button" className="btn btn-sm" onClick={() => alternar(dobles, setDobles, d)}>Quitar</button>
                    </span>
                  ) : esDueno && (
                    <button type="button" className="btn btn-sm" onClick={() => alternar(dobles, setDobles, d)}>+ Otro horario ese día</button>
                  )}
                </div>
              ) : <span className="app-dato">Cerrado</span>}
              {error && <p className="falta">{error}</p>}
            </div>
          );
        })}
      </fieldset>
      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className={estado.ok ? "app-aviso" : "sr-only"}>{estado.ok ? "Horario guardado." : ""}</p>
      {esDueno && <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Guardando…" : "Guardar horario"}</button>}
    </form>
  );
}
