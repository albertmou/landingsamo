import { plans } from "@/app/data/landing";

export default function Pricing() {
  return (
    <section id="precios" className="precios">
      <div className="ancho">
        <h2>Cuánto cuesta</h2>
        <p className="lead" style={{ marginTop: 16 }}>
          Son precios de lanzamiento, en colones. No hay contrato: cancelás cuando querás.
        </p>
        <div className="planes">
          {plans.map((p) => (
            <article key={p.name} className={`plan ${p.highlight ? "uno" : ""}`}>
              <h3>{p.name}</h3>
              <p className="para">{p.description}</p>
              <p className="precio">{p.price}</p>
              {p.period && <p>{p.period}</p>}
              <ul>
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <a href="#contacto" className={`btn ${p.highlight ? "btn-primary" : ""}`}>
                {p.cta}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
