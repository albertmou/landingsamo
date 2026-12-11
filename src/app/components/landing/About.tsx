import Image from "next/image";
import Section from "./Section";

export default function About() {
  return (
    <Section
      eyebrow="Quiénes somos"
      title={
        <>
          Tecnología hecha <em>cerca de ti</em>
        </>
      }
    >
      <div className="card grid md:grid-cols-[320px_1fr] overflow-hidden">
        <div className="relative min-h-[280px]">
          <Image
            src="/mainImages/CharlaCTPE.webp"
            alt="Christopher Monge dando una charla"
            fill
            sizes="(min-width: 768px) 320px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="p-7 md:p-10">
          <h3 className="font-display text-[28px] leading-tight">Christopher Monge</h3>
          <p className="eyebrow mt-2">Fundador · desarrollador y contador</p>
          <p className="mt-5 text-[16px] text-[var(--paper-dim)] max-w-2xl">
            Desarrollo software con formación contable: leo un negocio como leo un código. Deep
            nace de ver los mismos problemas una y otra vez en los negocios de mi pueblo, y de
            saber que se pueden resolver con tecnología bien hecha, a un precio justo.
          </p>
          <p className="mt-4 text-[15px] text-[var(--paper-dim)] max-w-2xl">
            También creamos <span className="font-display italic text-[var(--paper)]">DeepBug</span>,
            nuestra revista de tecnología en español sobre inteligencia artificial, gaming y
            ciberseguridad.
          </p>
        </div>
      </div>
    </Section>
  );
}
