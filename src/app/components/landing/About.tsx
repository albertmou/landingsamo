import Image from "next/image";
import { faqs } from "@/app/data/landing";

// Quién está detrás y las preguntas frecuentes, lado a lado.
export default function About() {
  return (
    <section id="preguntas" className="gente">
      <div className="ancho">
        <div>
          <Image
            src="/mainImages/CharlaCTPE.webp"
            alt="Christopher Monge dando una charla"
            width={640}
            height={480}
            sizes="(min-width: 860px) 45vw, 100vw"
          />
          <h3>Christopher Monge</h3>
          <p>
            Desarrollador y contador. Leo un negocio como leo un código. Deep nace de ver los mismos
            problemas una y otra vez en los negocios de mi pueblo, y de saber que se resuelven con
            tecnología bien hecha y a un precio justo.
          </p>
          <p>
            También creamos DeepBug, nuestra revista de tecnología en español sobre inteligencia
            artificial, gaming y ciberseguridad.
          </p>
        </div>
        <div>
          <h2>Lo que más preguntan</h2>
          <div style={{ marginTop: 26 }}>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
