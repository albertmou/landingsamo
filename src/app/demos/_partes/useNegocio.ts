"use client";

import { useCallback, useEffect, useState } from "react";
import { cargar, guardar, reiniciar, type Tipo } from "@/lib/motores/almacen";
import { momento, type Momento } from "@/lib/motores/fechas";
import type { Negocio } from "@/lib/motores/negocio";

export type Estado = { tipo: Tipo; n: Negocio; ahora: Momento };

/** El negocio de ejemplo guardado en el navegador. Es null mientras carga. */
export function useNegocio(inicial: Tipo) {
  const [estado, setEstado] = useState<Estado | null>(null);

  const elegir = useCallback((tipo: Tipo) => setEstado({ tipo, n: cargar(tipo), ahora: momento(new Date()) }), []);

  // localStorage solo existe en el navegador: se lee después de montar.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => elegir(inicial), [elegir, inicial]);

  /** Aplica un cambio y lo guarda. Devuelve el mensaje de error, o null si salió bien. */
  const cambiar = (fn: (n: Negocio, ahora: Momento) => Negocio): string | null => {
    if (!estado) return null;
    const ahora = momento(new Date());
    try {
      const n = fn(estado.n, ahora);
      guardar(estado.tipo, n);
      setEstado({ ...estado, n, ahora });
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "No se pudo guardar.";
    }
  };

  const borrar = () => {
    if (!estado || !window.confirm("¿Volver a los datos de ejemplo? Se borra lo que agregaste en este negocio.")) return;
    setEstado({ ...estado, n: reiniciar(estado.tipo), ahora: momento(new Date()) });
  };

  return { estado, elegir, cambiar, borrar };
}
