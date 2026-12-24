"use client";

import { useState, useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import type { Tarea as TipoTarea } from "@/lib/negocio/panel";
import { marcarRecordada } from "./agenda-acciones";
import { prepararCupon } from "./panel-acciones";

// Una tarea del día con su mensaje. En cumpleaños y "volvé" el cupón se crea al tocar "Preparar".
export default function Tarea({ t }: { t: TipoTarea }) {
  const [mensaje, setMensaje] = useState(t.mensaje);
  const [error, setError] = useState("");
  const [cargando, iniciar] = useTransition();
  const conCupon = t.tipo === "cumple" || t.tipo === "volver";

  return (
    <li className="app-tarea" data-tipo={t.tipo}>
      <span>
        <strong>{t.titulo}</strong>
        <span className="app-dato">{t.detalle}</span>
        {error && <span className="falta" role="alert">{error}</span>}
      </span>
      {mensaje ? (
        <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(mensaje, t.telefono)}
          onClick={() => { if (t.tipo === "cita") void marcarRecordada(t.ref); }}>
          <MessageCircle aria-hidden="true" /> {t.tipo === "compra" ? "Escribir el pedido" : "Enviar por WhatsApp"}
        </a>
      ) : conCupon && (
        <button type="button" className="btn btn-sm" disabled={cargando}
          onClick={() => iniciar(async () => {
            const r = await prepararCupon(t.tipo as "cumple" | "volver", t.ref);
            if (r.mensaje) setMensaje(r.mensaje); else setError(r.error ?? "No se pudo preparar.");
          })}>
          {cargando ? "Preparando…" : `Preparar mensaje con cupón de ${t.tipo === "cumple" ? 15 : 10}%`}
        </button>
      )}
    </li>
  );
}
