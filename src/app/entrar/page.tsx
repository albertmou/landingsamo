import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MarcoApp, { Pendiente } from "@/app/components/app/MarcoApp";
import { destinoSeguro } from "@/lib/cuentas/cuentas";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearCliente } from "@/lib/supabase/server";
import FormEntrar from "./FormEntrar";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const destino = destinoSeguro((await searchParams).siguiente);
  if (!supabaseConfigurado) {
    return (
      <MarcoApp>
        <Pendiente />
      </MarcoApp>
    );
  }
  const supabase = await crearCliente();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(destino);
  return (
    <MarcoApp>
      <FormEntrar destino={destino} />
    </MarcoApp>
  );
}
