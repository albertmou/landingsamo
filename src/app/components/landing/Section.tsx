type SectionProps = {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

// Contenedor común de las secciones: mismo ancho, ritmo vertical y encabezado.
export default function Section({ id, eyebrow, title, intro, children, className = "" }: SectionProps) {
  return (
    <section id={id} className={`scroll-mt-20 py-16 md:py-24 ${className}`}>
      <div className="mx-auto max-w-6xl px-6">
        <header className="max-w-2xl mb-12">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          <h2 className="section-title !mb-0">{title}</h2>
          {intro && <p className="mt-5 text-[17px] text-[var(--paper-dim)]">{intro}</p>}
        </header>
        {children}
      </div>
    </section>
  );
}
