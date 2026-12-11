import { Check } from "lucide-react";
import { plans } from "@/app/data/landing";
import Section from "./Section";

export default function Pricing() {
  return (
    <Section
      id="precios"
      eyebrow="Precios"
      title={
        <>
          Precios claros, <em>sin letra pequeña</em>
        </>
      }
      intro="Precios de lanzamiento en colones. Sin contratos: pagas mes a mes y cancelas cuando quieras."
    >
      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <article
            key={p.name}
            className={`card p-7 flex flex-col ${p.highlight ? "!border-[var(--bug)] !bg-[#10171d]" : ""}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[26px] leading-tight">{p.name}</h3>
              {p.highlight && (
                <span className="rounded-[3px] bg-[var(--bug)] px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]">
                  Cupos limitados
                </span>
              )}
            </div>
            <p className="mt-2 text-[15px] text-[var(--paper-dim)]">{p.description}</p>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="font-display text-[44px] leading-none tabular-nums">{p.price}</span>
              {p.period && <span className="text-[14px] text-[var(--paper-dim)]">{p.period}</span>}
            </p>
            <ul className="mt-6 space-y-2.5 text-[15px]">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <a
              href="#contacto"
              className={`btn mt-8 !py-3 !text-[14px] ${p.highlight ? "btn-primary" : ""}`}
            >
              {p.cta}
            </a>
          </article>
        ))}
      </div>
    </Section>
  );
}
