import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import MarcoApp from "@/app/components/app/MarcoApp";
import { enlaceWhatsapp } from "@/lib/cuentas/cuentas";
import { contexto } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Ayuda", robots: { index: false } };

const PREGUNTAS: { tema: string; items: [string, string][] }[] = [
  { tema: "Empezar", items: [
    ["¿Cómo invito a alguien de mi equipo?", "En Negocio y equipo, escribí su nombre y tocá «Crear enlace de invitación». Mandale el enlace por WhatsApp: entra con su correo y queda como empleado. El enlace vale 7 días y sirve una sola vez."],
    ["¿Qué ve un empleado?", "Anota ventas, gastos, pedidos y citas, y ve el inventario y los clientes. No ve la utilidad del negocio, ni lo que anotaron otros en la caja, ni puede cambiar precios, horarios o borrar cosas."],
    ["¿Cómo entro desde otro celular?", "Con el mismo correo: te llega un código de 6 números. No hay contraseñas que recordar."],
  ] },
  { tema: "Caja e inventario", items: [
    ["¿Cómo subo una factura?", "En Inventario, tocá «Subir factura» y tomale una foto. Deep la lee, vos revisás que esté bien y al guardar se suma al inventario. La imagen original queda guardada."],
    ["¿Qué pasa si la lectura automática se equivoca?", "Antes de guardar podés corregir cualquier línea. Si no se pudo leer, la llenás a mano y la foto igual queda guardada."],
    ["¿Cómo le paso la caja a mi contador?", "En Caja, elegí el mes y tocá «Exportar CSV». Se abre en Excel o Google Sheets."],
  ] },
  { tema: "Pedidos y citas", items: [
    ["¿Dónde está mi link para pedidos o reservas?", "El de pedidos está en Catálogo y el de reservas en Agenda → Servicios y horario. Los dos tienen un QR para imprimir."],
    ["¿Qué pasa cuando acepto un pedido?", "La venta entra a la caja, se descuenta del inventario lo que usa cada producto y, si dejó su teléfono, el cliente queda registrado. Si lo cancelás, todo vuelve a como estaba."],
    ["¿Cómo se envían los recordatorios de citas?", "En el panel y en la agenda aparecen las citas de mañana con el mensaje ya escrito: un toque y se abre WhatsApp."],
  ] },
  { tema: "Clientes y datos", items: [
    ["¿Puedo mandarle promociones a cualquiera?", "Solo a quienes marcaron que aceptan recibirlas. Deep lo respeta en el panel y en las campañas."],
    ["¿Qué pasa si borro algo por error?", "En Respaldos están las copias de cada día. Podés volver a cualquiera de ellas; lo de ahora se guarda antes, por si te arrepentís."],
    ["¿Mis datos los puede ver otro negocio?", "No. La base de datos solo deja ver los datos de un negocio a las personas de ese negocio."],
  ] },
];

export default async function AyudaPage() {
  const ctx = supabaseConfigurado ? await contexto() : null;
  const soporte = process.env.NEXT_PUBLIC_WHATSAPP_SOPORTE?.replace(/\D/g, "").slice(-8);
  return (
    <MarcoApp negocios={ctx?.negocios} actual={ctx?.actual}>
      <header className="app-titulo">
        <Link href="/app" className="app-volver"><ArrowLeft aria-hidden="true" /> Panel</Link>
        <h1>Ayuda</h1>
        <p>Las preguntas más comunes. Si no encontrás la respuesta, escribinos.</p>
      </header>
      {soporte && (
        <p><a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={enlaceWhatsapp(`Hola Deep, necesito ayuda${ctx?.actual ? ` con ${ctx.actual.nombre}` : ""}.`, soporte)}>
          <MessageCircle aria-hidden="true" /> Escribirle a soporte por WhatsApp
        </a></p>
      )}
      {PREGUNTAS.map((g) => (
        <section key={g.tema} className="tarjeta" aria-labelledby={`t-${g.tema}`}>
          <h2 id={`t-${g.tema}`}>{g.tema}</h2>
          {g.items.map(([p, r]) => (
            <details key={p} className="app-pregunta">
              <summary>{p}</summary>
              <p>{r}</p>
            </details>
          ))}
        </section>
      ))}
    </MarcoApp>
  );
}
