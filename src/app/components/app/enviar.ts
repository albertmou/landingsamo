"use client";

import { startTransition, type FormEvent } from "react";

/**
 * Envía un formulario a una acción sin el reinicio automático de React 19: si la
 * acción devuelve errores, lo que la persona escribió sigue ahí. Cada formulario
 * se limpia solo cuando sale bien (cambiando su `key`).
 */
export const enviarSinReiniciar = (accion: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const datos = new FormData(e.currentTarget);
  startTransition(() => accion(datos));
};
