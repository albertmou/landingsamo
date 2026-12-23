import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BotonTema from "@/app/components/marca/BotonTema";
import Simbolo from "@/app/components/marca/Simbolo";
import type { Tipo } from "@/lib/motores/almacen";
import { demos } from "@/app/data/landing";

type Props = {
  demo: string; // clave en `demos`
  titulo: string;
  texto: string;
  negocio?: { tipo: Tipo; elegir: (t: Tipo) => void };
  borrar?: () => void;
  children: React.ReactNode;
};

/** Encabezado, título y cierre comunes a las demos conectadas. */
export default function Marco({ demo, titulo, texto, negocio, borrar, children }: Props) {
  const { simbolo, etiqueta } = demos.find((d) => d.key === demo)!;
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[var(--linea)] bg-[var(--barra)] backdrop-blur px-6 py-4 flex items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--texto-2)] hover:text-[var(--texto)]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a Deep
        </Link>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Demo · {etiqueta}</span>
          <BotonTema />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
        <div className="flex items-center justify-between gap-8">
          <div>
            <h1 className="font-display !font-extrabold text-[clamp(36px,6vw,56px)] leading-[1.05] tracking-[-0.02em]">{titulo}</h1>
            <p className="mt-4 text-[var(--texto-2)] max-w-2xl">{texto}</p>
            {negocio && (
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Negocio de ejemplo">
                {(["soda", "salon"] as const).map((t) => (
                  <button key={t} type="button" className="chip" aria-pressed={negocio.tipo === t} onClick={() => negocio.elegir(t)}>
                    {t === "soda" ? "Una soda" : "Un salón"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Simbolo nombre={simbolo} className="hidden md:block w-56 shrink-0 rounded-[var(--r2)]" />
        </div>
        {children}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--linea)] pt-6">
          <p className="text-[14px] text-[var(--texto-2)] max-w-xl">
            Demo de Deep con personas inventadas. Lo que agregués se guarda solo en este navegador, y
            los mensajes salen únicamente cuando vos los enviás.
          </p>
          {borrar && (
            <button type="button" onClick={borrar} className="btn btn-sm">
              Volver al ejemplo
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export function Dato({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <div className="card p-5">
      <p className="text-[14px] text-[var(--texto-2)]">{nombre}</p>
      <p className="mt-1 font-semibold tabular-nums text-2xl">{valor}</p>
      {nota && <p className="mt-1 text-[14px] text-[var(--texto-2)]">{nota}</p>}
    </div>
  );
}

export function Aviso({ error, bien }: { error?: string | null; bien?: string | null }) {
  return (
    <p role="status" className={`text-[15px] font-semibold ${error ? "text-[var(--accion-texto)]" : "text-[var(--bien)]"}`}>
      {error || bien}
    </p>
  );
}

export const Cargando = () => <p className="card p-6 text-[var(--texto-2)]">Abriendo el negocio de ejemplo…</p>;

export function Campo({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <label className="block text-[14px] text-[var(--texto-2)]">
      {nombre}
      {children}
    </label>
  );
}
export const campo = "mt-1 w-full field p-3 text-[16px]";
