import { ArrowRight, Check } from "lucide-react";
import HeroPanel from "./HeroPanel";

const promises = ["Gratis 3 meses para negocios piloto", "Sin contratos", "Todo desde tu celular"];

export default function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 md:pt-24 md:pb-28 grid lg:grid-cols-[1.1fr_1fr] gap-14 items-center">
      <div>
        <p className="eyebrow mb-5">Automatización para negocios locales</p>
        <h1 className="font-display font-light text-[clamp(44px,7vw,84px)] leading-[0.95] tracking-[-0.03em]">
          Tu negocio, <em className="font-normal">en piloto automático.</em>
        </h1>
        <p className="mt-6 max-w-xl text-[18px] text-[var(--paper-dim)]">
          Pedidos por WhatsApp, inventario y compras, caja y marketing en un solo sistema. Hecho
          para sodas, pulperías, salones y los negocios de tu pueblo.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#contacto" className="btn btn-primary !px-6 !py-3 !text-[15px]">
            Quiero ser negocio piloto <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href="#demos" className="btn !px-6 !py-3 !text-[15px]">
            Probar las demos
          </a>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-[var(--paper-dim)]">
          {promises.map((p) => (
            <li key={p} className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" /> {p}
            </li>
          ))}
        </ul>
      </div>
      <HeroPanel />
    </section>
  );
}
