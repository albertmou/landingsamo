import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/app/components/marca/Logo";
import { TIPOS_NEGOCIO } from "@/lib/cuentas/cuentas";
import type { FilaHorario, Ocupado } from "@/lib/negocio/agenda";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import Reservar from "./Reservar";

export const dynamic = "force-dynamic";

async function cargar(slug: string) {
  if (!supabaseConfigurado) return null;
  const supabase = await crearCliente();
  const { data } = await supabase.rpc("ver_agenda", { p_slug: slug });
  return data?.[0] ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const n = await cargar((await params).slug);
  return n ? { title: `Reservá en ${n.negocio}`, description: `Reservá tu cita en ${n.negocio}, con Deep.` } : { title: "Reservas", robots: { index: false } };
}

export default async function ReservaPublica({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = await cargar(slug);
  const servicios = ((n?.servicios ?? []) as { id: string; nombre: string; minutos: number; precio: number }[]).map((s) => ({ ...s, precio: Number(s.precio) }));
  const horario = (n?.horario ?? []) as FilaHorario[];

  return (
    <div className="landing publico">
      <main className="ancho publico-cuerpo">
        {!n ? (
          <section className="tarjeta">
            <h1>No encontramos esta agenda</h1>
            <p className="lead">Revisá que el link esté completo o pedile uno nuevo al negocio.</p>
          </section>
        ) : (
          <>
            <header className="publico-cabeza">
              <p className="app-dato">{TIPOS_NEGOCIO[n.tipo]}</p>
              <h1>{n.negocio}</h1>
              <p className="lead">Reservá tu cita en pocos pasos.</p>
            </header>
            {!n.abierto ? (
              <p className="app-nota">Este negocio no está recibiendo reservas en línea por ahora.</p>
            ) : !servicios.length || !horario.length ? (
              <p className="app-nota">Este negocio todavía no abrió su agenda en línea. Volvé pronto.</p>
            ) : (
              <Reservar slug={slug} negocio={n.negocio} telefono={n.telefono} servicios={servicios} horario={horario}
                ocupado={(n.ocupado ?? []) as Ocupado[]} ahora={{ fecha: n.hoy, hora: n.ahora.slice(0, 5) }} />
            )}
          </>
        )}
        <p className="publico-hecho">Hecho con <Link href="/" aria-label="Deep"><Logo /></Link></p>
      </main>
    </div>
  );
}
