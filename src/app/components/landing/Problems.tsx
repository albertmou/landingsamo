import { problems } from "@/app/data/landing";
import Section from "./Section";

export default function Problems() {
  return (
    <Section
      id="problemas"
      eyebrow="El problema"
      title={
        <>
          Lo que vemos todos los días en <em>los negocios del pueblo</em>
        </>
      }
      intro="Gente que trabaja duro y vende bien, pero pierde horas y dinero en tareas que un sistema puede hacer solo."
    >
      <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--line)] border border-[var(--line)]">
        {problems.map((p, i) => (
          <li key={p.title} className="bg-[var(--ink)] p-7">
            <span className="font-mono text-[13px] text-[var(--accent-text)]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 font-display text-[22px] leading-tight">{p.title}</h3>
            <p className="mt-3 text-[15px] text-[var(--paper-dim)]">{p.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
