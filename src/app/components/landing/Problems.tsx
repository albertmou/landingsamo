import { problems } from "@/app/data/landing";

export default function Problems() {
  return (
    <section id="problemas" className="suena">
      <div className="ancho">
        <h2>¿Te suena conocido?</h2>
        <ul>
          {problems.map((p) => (
            <li key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
