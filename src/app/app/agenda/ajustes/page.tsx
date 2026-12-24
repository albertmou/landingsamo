import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft } from "lucide-react";
import MarcoApp, { NoIncluido, Pendiente } from "@/app/components/app/MarcoApp";
import { origen } from "@/lib/cuentas/origen";
import { contexto, incluye } from "@/lib/cuentas/sesion";
import { supabaseConfigurado } from "@/lib/supabase/config";
import Compartir from "../../catalogo/Compartir";
import HorarioForm from "./HorarioForm";
import Servicio from "./Servicio";
import ServicioForm from "./ServicioForm";

export const metadata: Metadata = { title: "Servicios y horario", robots: { index: false } };

export default async function AjustesAgenda() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/agenda/ajustes");
  if (!actual) redirect("/app");
  if (!incluye(actual, "agenda")) return <MarcoApp negocios={negocios} actual={actual}><NoIncluido modulo="la agenda" /></MarcoApp>;

  const [{ data: servicios }, { data: horarios }] = await Promise.all([
    supabase.from("servicios").select("id, nombre, minutos, precio, activo").eq("negocio_id", actual.id).order("nombre"),
    supabase.from("horarios").select("dia, abre, cierra").eq("negocio_id", actual.id),
  ]);
  const esDueno = actual.rol === "dueno";
  const enlace = `${await origen()}/r/${actual.slug}`;
  const tinta = "#0b2f3a";
  const [svg, png] = await Promise.all([
    QRCode.toString(enlace, { type: "svg", margin: 1, color: { dark: tinta, light: "#ffffff" } }),
    QRCode.toDataURL(enlace, { width: 1024, margin: 2, color: { dark: tinta, light: "#ffffff" } }),
  ]);

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <Link href="/app/agenda" className="app-volver"><ArrowLeft aria-hidden="true" /> Agenda</Link>
        <h1>Servicios y horario</h1>
        <p>Con esto, tus clientes ven solo los espacios en que de verdad podés atenderlos.</p>
      </header>
      {!esDueno && <p className="app-nota">Solo la persona dueña puede cambiar los servicios, los precios y el horario.</p>}

      <section className="tarjeta app-qr" aria-labelledby="qr-titulo">
        <div className="app-qr-codigo" role="img" aria-label={`Código QR que abre ${enlace}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <h2 id="qr-titulo">Tu link para reservar</h2>
          <p className="app-url">{enlace}</p>
          <p className="app-dato">Ponelo en tu Instagram, en el estado de WhatsApp o impreso en el local.</p>
          <Compartir enlace={enlace} negocio={actual.nombre} png={png} mensaje={`Reservá tu cita en ${actual.nombre} aquí: ${enlace}`} />
        </div>
      </section>

      <section className="tarjeta" aria-labelledby="servicios-titulo">
        <h2 id="servicios-titulo">Servicios ({servicios?.length ?? 0})</h2>
        {servicios?.length ? (
          <ul className="app-lista">{servicios.map((s) => <Servicio key={s.id} s={{ ...s, precio: Number(s.precio) }} esDueno={esDueno} />)}</ul>
        ) : <p>Todavía no hay servicios.</p>}
        {esDueno && (<><h3>Agregar un servicio</h3><ServicioForm /></>)}
      </section>

      <section className="tarjeta" aria-labelledby="horario-titulo">
        <h2 id="horario-titulo">Horario de atención</h2>
        <HorarioForm filas={horarios ?? []} esDueno={esDueno} />
      </section>
    </MarcoApp>
  );
}
