import { steps } from "@/app/data/landing";
import Rueda from "../marca/Rueda";

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="empezar">
      <div className="ancho">
        <h2>De la libreta al sistema, con ayuda</h2>
        <ol>
          {steps.map((s) => (
            <li key={s.title}>
              <Rueda nombre={s.title} />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
