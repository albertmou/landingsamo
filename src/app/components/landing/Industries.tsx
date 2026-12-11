import { industries } from "@/app/data/landing";
import Section from "./Section";

export default function Industries() {
  return (
    <Section
      eyebrow="Para quién"
      title={
        <>
          Hecho para negocios <em>como el tuyo</em>
        </>
      }
    >
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--line)] border border-[var(--line)]">
        {industries.map((i) => (
          <li key={i.name} className="bg-[var(--ink)] p-7 transition-colors hover:bg-[var(--ink-soft)]">
            <h3 className="font-display text-[22px] leading-tight">{i.name}</h3>
            <p className="mt-2 text-[15px] text-[var(--paper-dim)]">{i.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
