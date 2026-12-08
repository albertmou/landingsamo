import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import { projects, soda506 } from "@/app/data/projects";

const Portafolio = () => {
  return (
    <section id="proyectos">
      <h2 className="section-title">Nuestros proyectos</h2>

      {/* Trabajo con clientes */}
      <div className="mb-12">
        <h3 className="font-display text-[28px] leading-tight">{soda506.name}</h3>
        <p className="text-[var(--paper-dim)] mt-1 mb-4 max-w-2xl">{soda506.blurb}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {soda506.images.map((img) => (
            <div
              key={img.src}
              className="relative aspect-[4/5] rounded-[3px] overflow-hidden border border-[var(--line)]"
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Desarrollo */}
      <h3 className="font-display text-[28px] leading-tight mb-4">Herramientas para tu negocio</h3>
      <div className="grid md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <article key={p.name} className="card p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <h4 className="font-display text-[24px] leading-tight">{p.name}</h4>
              <span className="shrink-0 rounded-[3px] border border-[var(--line)] px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-[var(--paper-dim)]">
                {p.status}
              </span>
            </div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
              Problema: <span className="normal-case tracking-normal text-[13px] text-[var(--paper-dim)]">{p.problem}</span>
            </p>
            <p className="text-sm text-[var(--paper)] leading-relaxed">{p.blurb}</p>
            <ul className="flex flex-wrap gap-2">
              {p.stack.map((s) => (
                <li
                  key={s}
                  className="font-mono text-xs px-2 py-1 rounded-[3px] border border-[var(--line)] text-[var(--paper-dim)]"
                >
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex gap-4 text-sm">
              {p.demo &&
                (p.demo.startsWith("/") ? (
                  <Link
                    href={p.demo}
                    className="inline-flex items-center gap-1 hover:text-[var(--accent-text)]"
                  >
                    Probar demo <ArrowUpRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <a
                    href={p.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--accent-text)]"
                  >
                    Ver sitio <ArrowUpRight className="h-4 w-4" />
                  </a>
                ))}
              {p.repo && (
                <a
                  href={p.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--paper-dim)] hover:text-[var(--accent-text)]"
                >
                  <Github className="h-4 w-4" /> Código
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
export default Portafolio;
