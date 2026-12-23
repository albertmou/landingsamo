import { industries } from "@/app/data/landing";
import Simbolo from "../marca/Simbolo";

export default function Industries() {
  return (
    <section className="quienes">
      <div className="ancho">
        <h2>¿Para qué negocios es?</h2>
        <ul>
          {industries.map((i) => (
            <li key={i.name}>
              <Simbolo nombre={i.simbolo} />
              <h3>{i.name}</h3>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
