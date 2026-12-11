import { businessTypes } from "@/app/data/landing";

const label = "block text-[13px] text-[var(--paper-dim)] mb-2";

export default function Contact() {
  return (
    <section id="contacto" className="scroll-mt-20 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-6 grid lg:grid-cols-[1fr_1.1fr] gap-12">
        <div>
          <p className="eyebrow mb-4">Programa piloto</p>
          <h2 className="section-title !mb-0">
            Sé de los primeros negocios <em>en usar Deep</em>
          </h2>
          <p className="mt-5 text-[17px] text-[var(--paper-dim)] max-w-md">
            Cuéntanos de tu negocio. Te escribimos por WhatsApp para agendar un diagnóstico
            gratis, sin compromiso.
          </p>
          <ul className="mt-8 space-y-3 text-[15px]">
            <li className="flex gap-3">
              <span className="font-mono text-[var(--accent-text)]">01</span> Respondemos en menos
              de 24 horas.
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-[var(--accent-text)]">02</span> Diagnóstico de tu
              negocio sin costo.
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-[var(--accent-text)]">03</span> Tres meses gratis si
              entras como piloto.
            </li>
          </ul>
        </div>

        <form action="https://formspree.io/f/xkndqpjd" method="post" className="card p-6 md:p-8 grid gap-5">
          <input type="hidden" name="_subject" value="Nuevo negocio interesado en Deep" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="c-nombre" className={label}>
                Tu nombre
              </label>
              <input id="c-nombre" name="nombre" required autoComplete="name" className="field w-full p-3" />
            </div>
            <div>
              <label htmlFor="c-negocio" className={label}>
                Nombre del negocio
              </label>
              <input id="c-negocio" name="negocio" required autoComplete="organization" className="field w-full p-3" />
            </div>
          </div>
          <div>
            <label htmlFor="c-tipo" className={label}>
              Tipo de negocio
            </label>
            <select id="c-tipo" name="tipo" required defaultValue="" className="field w-full p-3">
              <option value="" disabled>
                Elige una opción
              </option>
              {businessTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="c-whatsapp" className={label}>
                WhatsApp
              </label>
              <input
                id="c-whatsapp"
                name="whatsapp"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="8888-8888"
                className="field w-full p-3"
              />
            </div>
            <div>
              <label htmlFor="c-email" className={label}>
                Correo (opcional)
              </label>
              <input id="c-email" name="email" type="email" autoComplete="email" className="field w-full p-3" />
            </div>
          </div>
          <div>
            <label htmlFor="c-mensaje" className={label}>
              ¿Qué te quita más tiempo hoy? (opcional)
            </label>
            <textarea id="c-mensaje" name="mensaje" rows={3} className="field w-full p-3" />
          </div>
          <button type="submit" className="btn btn-primary !py-3.5 !text-[15px]">
            Quiero ser negocio piloto
          </button>
          <p className="text-[12px] text-[var(--paper-dim)]">
            Solo usamos tus datos para contactarte sobre Deep.
          </p>
        </form>
      </div>
    </section>
  );
}
