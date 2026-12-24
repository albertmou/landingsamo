import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, Download } from "lucide-react";
import Confirmar from "@/app/components/app/Confirmar";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { describir, ESTADO_PAGO, METODO_PAGO, type Estado } from "@/lib/cobros/membresia";
import { enlaceTarjeta } from "@/lib/cobros/pasarela";
import { contexto } from "@/lib/cuentas/sesion";
import { ahoraCR } from "@/lib/negocio/agenda";
import { hoyCR } from "@/lib/negocio/caja";
import { colones, fechaLarga } from "@/lib/motores/fechas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { cancelarMembresia } from "../cobros-acciones";
import { ElegirPlan, ReportarPago } from "./Formularios";

export const metadata: Metadata = { title: "Membresía", robots: { index: false } };

const NOMBRES: Record<string, string> = { pedidos: "Pedidos", catalogo: "Catálogo con QR", caja: "Caja y finanzas", clientes: "Clientes", inventario: "Inventario y facturas con IA", agenda: "Citas y reservas", marketing: "Marketing y WhatsApp automático" };

export default async function MembresiaPage() {
  if (!supabaseConfigurado) return <MarcoApp><Pendiente /></MarcoApp>;
  const { supabase, user, negocios, actual } = await contexto();
  if (!user) redirect("/entrar?siguiente=/app/membresia");
  if (!actual) redirect("/app");
  const esDueno = actual.rol === "dueno";
  const [{ data: s }, { data: planes }, { data: pagos }] = await Promise.all([
    supabase.from("suscripciones").select("plan_id, proximo_cobro, atrasada_desde, solo_lectura_desde, borrar_desde").eq("negocio_id", actual.id).maybeSingle(),
    supabase.from("planes").select("id, nombre, precio, modulos, usuarios, descripcion").order("orden"),
    esDueno ? supabase.from("pagos").select("id, monto, metodo, estado, referencia, periodo_hasta, nota, creado_en").eq("negocio_id", actual.id).order("creado_en", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  const plan = planes?.find((p) => p.id === (s?.plan_id ?? "negocio"));
  const precio = Number(plan?.precio ?? 0);
  const hoy = ahoraCR().fecha;
  const estado = describir(actual.estado as Estado, s ?? { plan_id: "negocio", proximo_cobro: null, atrasada_desde: null, solo_lectura_desde: null, borrar_desde: null }, precio, hoy, actual.piloto_hasta);
  const sinpe = process.env.NEXT_PUBLIC_SINPE_DEEP?.replace(/\D/g, "").slice(-8);
  const tarjeta = enlaceTarjeta(actual.id);
  const enRevision = (pagos ?? []).some((p) => p.estado === "reportado");

  return (
    <MarcoApp negocios={negocios} actual={actual}>
      <header className="app-titulo">
        <Link href="/app" className="app-volver"><ArrowLeft aria-hidden="true" /> Panel</Link>
        <h1>Membresía</h1>
      </header>

      <section className="tarjeta app-estado" data-tono={estado.tono} aria-labelledby="estado-titulo">
        <h2 id="estado-titulo">{estado.titulo}</h2>
        <p>{estado.texto}</p>
        <p className="app-dato">Plan {plan?.nombre} · {colones(precio)} al mes</p>
      </section>
      {!esDueno && <p className="app-nota">Los pagos y el plan los maneja la persona dueña del negocio.</p>}

      {esDueno && actual.estado !== "piloto" && (
        <section className="tarjeta" aria-labelledby="pagar-titulo">
          <h2 id="pagar-titulo">Pagar {colones(precio)}</h2>
          {enRevision ? <p className="app-aviso">Tu pago está en revisión. Deep lo confirma en menos de un día hábil.</p> : (
            <>
              {sinpe && (
                <ol className="app-pasos-pago">
                  <li>Hacé un SINPE Móvil de <strong>{colones(precio)}</strong> al <strong>{sinpe.slice(0, 4)}-{sinpe.slice(4)}</strong>{process.env.NEXT_PUBLIC_SINPE_NOMBRE ? ` (${process.env.NEXT_PUBLIC_SINPE_NOMBRE})` : ""}.</li>
                  <li>En el detalle escribí: <strong>Deep {actual.slug}</strong></li>
                  <li>Copiá aquí el número de comprobante:</li>
                </ol>
              )}
              {sinpe ? <ReportarPago /> : <p>Escribinos por WhatsApp y te pasamos los datos para pagar.</p>}
              {tarjeta && <p><a className="btn btn-sm" href={tarjeta} target="_blank" rel="noopener noreferrer"><CreditCard aria-hidden="true" /> Pagar con tarjeta</a></p>}
            </>
          )}
        </section>
      )}

      <section className="tarjeta" aria-labelledby="planes-titulo">
        <h2 id="planes-titulo">Planes</h2>
        {actual.estado === "piloto" && <p className="app-dato">Durante el piloto tenés todo incluido. Elegí el plan con el que vas a seguir después.</p>}
        <div className="app-planes">
          {(planes ?? []).map((p) => (
            <article key={p.id} className="app-plan" data-actual={p.id === plan?.id || undefined}>
              <h3>{p.nombre}</h3>
              <p className="app-plan-precio">{colones(Number(p.precio))} <span>al mes</span></p>
              <p className="app-dato">{p.descripcion}</p>
              <ul>
                {p.modulos.map((m) => <li key={m}>{NOMBRES[m] ?? m}</li>)}
                <li>Hasta {p.usuarios} persona{p.usuarios === 1 ? "" : "s"}</li>
              </ul>
              {esDueno && <ElegirPlan plan={p.id} nombre={p.nombre} actual={p.id === plan?.id} />}
            </article>
          ))}
        </div>
      </section>

      {esDueno && (pagos ?? []).length > 0 && (
        <section className="tarjeta" aria-labelledby="hist-titulo">
          <h2 id="hist-titulo">Pagos</h2>
          <ul className="app-lista">
            {(pagos ?? []).map((p) => (
              <li key={p.id}>
                <span><strong>{colones(Number(p.monto))} · {METODO_PAGO[p.metodo]}</strong>
                  <span className="app-dato">{fechaLarga(hoyCR(new Date(p.creado_en)))} · comprobante {p.referencia}{p.periodo_hasta ? ` · cubre hasta el ${fechaLarga(p.periodo_hasta)}` : ""}</span>
                  {p.nota && <span className="falta">{p.nota}</span>}</span>
                <span className="app-etiqueta" data-mensaje={p.estado === "aprobado" ? "enviado" : p.estado === "rechazado" ? "fallido" : "pendiente"}>{ESTADO_PAGO[p.estado]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {esDueno && (
        <section className="tarjeta" aria-labelledby="salir-titulo">
          <h2 id="salir-titulo">Tus datos son tuyos</h2>
          <p>Podés llevártelos cuando quieras: el respaldo completo y la caja de cada mes para tu contador.</p>
          <div className="botones">
            <a className="btn btn-sm" href="/app/respaldos/descargar" download><Download aria-hidden="true" /> Descargar todos mis datos</a>
            {actual.estado !== "cancelada" && (
              <Confirmar accion={cancelarMembresia} campos={{}} etiqueta="Cancelar la membresía"
                pregunta="¿Cancelar la membresía? Vas a poder ver y exportar tus datos por 30 días; después se borran. Si cambiás de idea, pagás y todo sigue como estaba.">
                Cancelar la membresía
              </Confirmar>
            )}
          </div>
        </section>
      )}
    </MarcoApp>
  );
}
