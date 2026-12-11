import { Plus } from "lucide-react";
import { faqs } from "@/app/data/landing";
import Section from "./Section";

export default function Faq() {
  return (
    <Section
      id="preguntas"
      eyebrow="Preguntas frecuentes"
      title={
        <>
          Lo que más <em>nos preguntan</em>
        </>
      }
    >
      <div className="max-w-3xl border-t border-[var(--line)]">
        {faqs.map((f) => (
          <details key={f.q} className="faq group border-b border-[var(--line)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px]">
              {f.q}
              <Plus
                className="h-5 w-5 shrink-0 text-[var(--accent-text)] transition-transform duration-200 group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-6 pr-10 text-[15px] text-[var(--paper-dim)]">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
