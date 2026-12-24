import type { Metadata } from "next";
import Link from "next/link";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { ROLES } from "@/lib/cuentas/cuentas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import Aceptar from "./Aceptar";

export const metadata: Metadata = { title: "Invitación", robots: { index: false } };

const motivos: Record<string, string> = {
  usada: "Esta invitación ya se usó.",
  vencida: "Esta invitación venció.",
  revocada: "Esta invitación fue anulada.",
};

export default async function InvitacionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!supabaseConfigurado) {
    return (
      <MarcoApp>
        <Pendiente />
      </MarcoApp>
    );
  }
  const supabase = await crearCliente();
  const [{ data: filas }, { data: sesion }] = await Promise.all([
    supabase.rpc("ver_invitacion", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  const inv = filas?.[0];

  return (
    <MarcoApp>
      <section className="tarjeta app-entrar" aria-labelledby="inv-titulo">
        {!inv ? (
          <>
            <h1 id="inv-titulo">No encontramos esta invitación</h1>
            <p className="lead">Revisá que el enlace esté completo o pedile a quien te invitó que te mande otro.</p>
          </>
        ) : inv.estado !== "valida" ? (
          <>
            <h1 id="inv-titulo">{motivos[inv.estado] ?? "Esta invitación no se puede usar."}</h1>
            <p className="lead">Pedile a la persona dueña de {inv.negocio} que te mande una invitación nueva.</p>
          </>
        ) : (
          <>
            <h1 id="inv-titulo">{inv.nombre ? `${inv.nombre}, te invitaron a ${inv.negocio}` : `Te invitaron a ${inv.negocio}`}</h1>
            <p className="lead">
              Vas a entrar como <strong>{ROLES[inv.rol].toLowerCase()}</strong>.
              {inv.rol === "empleado" ? " Podrás anotar ventas, pedidos y citas." : " Podrás ver y cambiar todo el negocio."}
            </p>
            {sesion.user ? (
              <Aceptar token={token} />
            ) : (
              <p>
                <Link href={`/entrar?siguiente=${encodeURIComponent(`/invitacion/${token}`)}`} className="btn btn-primary">
                  Entrar para aceptar
                </Link>
              </p>
            )}
          </>
        )}
      </section>
    </MarcoApp>
  );
}
