"use client";

import { useState } from "react";
import { Check, Copy, Download, MessageCircle } from "lucide-react";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";

export default function Compartir({ enlace, negocio, png, mensaje }: { enlace: string; negocio: string; png: string; mensaje?: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="botones">
      <a className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer"
        href={enlaceWhatsapp(mensaje ?? `Hacé tu pedido a ${negocio} aquí: ${enlace}`)}>
        <MessageCircle aria-hidden="true" /> Compartir por WhatsApp
      </a>
      <button type="button" className="btn btn-sm" onClick={async () => { await navigator.clipboard.writeText(enlace); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}>
        {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copiado ? "Copiado" : "Copiar enlace"}
      </button>
      <a className="btn btn-sm" href={png} download={`qr-${mensaje ? "reservas-" : ""}${negocio.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`}>
        <Download aria-hidden="true" /> Descargar QR para imprimir
      </a>
    </div>
  );
}
