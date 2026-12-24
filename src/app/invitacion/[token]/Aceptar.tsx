"use client";

import { useActionState } from "react";
import { aceptarInvitacion, type Estado } from "@/app/app/acciones";

export default function Aceptar({ token }: { token: string }) {
  const [estado, accion, enviando] = useActionState<Estado, FormData>(aceptarInvitacion, {});
  return (
    <form action={accion}>
      <input type="hidden" name="token" value={token} />
      {estado.error && (
        <p className="falta" role="alert">
          {estado.error}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={enviando}>
        {enviando ? "Entrando…" : "Aceptar y entrar"}
      </button>
    </form>
  );
}
