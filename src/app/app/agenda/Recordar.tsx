"use client";

import { MessageCircle } from "lucide-react";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { marcarRecordada } from "../agenda-acciones";

export default function Recordar({ id, nombre, telefono, mensaje }: { id: string; nombre: string; telefono: string; mensaje: string }) {
  return (
    <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(mensaje, telefono)}
      onClick={() => void marcarRecordada(id)} aria-label={`Recordarle por WhatsApp a ${nombre}`}>
      <MessageCircle aria-hidden="true" /> Recordar
    </a>
  );
}
