"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { marcarEnviado } from "../../marketing-acciones";

export default function EnviarUno({ id, nombre, telefono, mensaje, enviado }: { id: string; nombre: string; telefono: string; mensaje: string; enviado: boolean }) {
  const [listo, setListo] = useState(enviado);
  return listo ? <span className="app-etiqueta" data-mensaje="enviado">Enviado</span> : (
    <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(mensaje, telefono)}
      onClick={() => { setListo(true); void marcarEnviado(id); }} aria-label={`Enviar a ${nombre} por WhatsApp`}>
      <MessageCircle aria-hidden="true" /> Enviar
    </a>
  );
}
