import { steps } from "@/app/data/landing";
import Section from "./Section";

export default function HowItWorks() {
  return (
    <Section
      id="como-funciona"
      eyebrow="Cómo funciona"
      title={
        <>
          De la libreta al sistema, <em>sin complicaciones</em>
        </>
      }
      intro="No te dejamos solo con una aplicación. Nos encargamos de la parte técnica para que tú sigas atendiendo tu negocio."
    >
      <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {steps.map((s, i) => (
          <li key={s.title} className="border-t border-[var(--bug)] pt-5">
            <span className="font-mono text-[13px] text-[var(--accent-text)]">
              Paso {i + 1}
            </span>
            <h3 className="mt-2 font-display text-[22px] leading-tight">{s.title}</h3>
            <p className="mt-2 text-[15px] text-[var(--paper-dim)]">{s.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
