"use client";

import { useEffect, useRef } from "react";
import type { Escenario } from "@/lib/marca/escena";
import type { Group } from "three";
import { ruedaInterior } from "@/lib/marca/rueda";

export type Cuadro = (
  e: Escenario,
  rueda: Group,
  tiempo: { t: number; dt: number; quieto: boolean },
) => void;

/**
 * La rueda de Deep en 3D. Primero se ve en SVG; three.js se descarga aparte y
 * la reemplaza cuando está lista. Con ahorro de datos o sin WebGL queda el SVG.
 * `alCuadro` debe ser estable (definida fuera del componente o con useCallback).
 */
export default function EscenaRueda({ z, alCuadro }: { z: number; alCuadro: Cuadro }) {
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (red?.saveData) return;
    let vivo = true;
    let escenario: Escenario | undefined;
    import("@/lib/marca/escena")
      .then(({ Escenario, rueda3D }) => {
        if (!vivo || !caja.current) return;
        const e = new Escenario(caja.current, z);
        const rueda = rueda3D("Deep");
        e.s.add(rueda);
        e.alCuadro = (t, dt, quieto) => alCuadro(e, rueda, { t, dt, quieto });
        escenario = e;
      })
      .catch((error) => console.warn("Sin 3D, queda la rueda plana.", error));
    return () => {
      vivo = false;
      escenario?.destruir();
    };
  }, [z, alCuadro]);

  return (
    <div ref={caja} className="escena">
      <div className="respaldo">
        <svg viewBox="-102 -102 204 204" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ruedaInterior("Deep") }} />
      </div>
    </div>
  );
}
