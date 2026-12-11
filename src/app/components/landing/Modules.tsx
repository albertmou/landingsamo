import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { modules, type ModuleStatus } from "@/app/data/landing";
import { moduleIcons } from "./icons";
import Section from "./Section";

const statusClass: Record<ModuleStatus, string> = {
  "Demo disponible": "border-[var(--bug)] text-[var(--accent-text)]",
  "En desarrollo": "border-[var(--line)] text-[var(--paper)]",
  Próximamente: "border-[var(--line)] text-[var(--paper-dim)]",
};

export default function Modules() {
  return (
    <Section
      id="soluciones"
      eyebrow="La solución"
      title={
        <>
          Un solo sistema para <em>todo tu negocio</em>
        </>
      }
      intro="Empieza con lo que más te duele y suma módulos cuando los necesites. Todo queda conectado: un pedido actualiza la caja, el inventario y tus clientes."
    >
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((m) => {
          const Icon = moduleIcons[m.key];
          return (
            <article key={m.key} className="card p-7 flex flex-col">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-[3px] border border-[var(--line)] bg-[var(--ink)]">
                  <Icon className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
                </span>
                <span
                  className={`rounded-[3px] border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] ${statusClass[m.status]}`}
                >
                  {m.status}
                </span>
              </div>
              <h3 className="mt-6 font-display text-[26px] leading-tight">{m.name}</h3>
              <p className="mt-3 text-[15px] text-[var(--paper-dim)]">{m.pitch}</p>
              <ul className="mt-5 space-y-2 text-[14px]">
                {m.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              {m.demo && (
                <Link
                  href={m.demo}
                  className="mt-auto pt-6 inline-flex items-center gap-1 text-[14px] text-[var(--accent-text)] hover:text-[var(--paper)]"
                >
                  Probar la demo <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
