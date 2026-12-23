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
            Soy desarrollador y contador. Hice Deep porque veía los mismos enredos una y otra vez en
            los negocios de mi pueblo: pedidos perdidos, cuentas en cuadernos y compras a última
            hora. Eso se puede resolver bien y a un precio justo.
          </p>
          <p>
            También hacemos DeepBug, una revista en español sobre inteligencia artificial, videojuegos
            y ciberseguridad.
          </p>
        </div>
        <div>
          <h2>Preguntas frecuentes</h2>
          <div style={{ marginTop: 26 }}>
            {faqs.map((f) => (
              <details key={f.q} className="duda">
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
