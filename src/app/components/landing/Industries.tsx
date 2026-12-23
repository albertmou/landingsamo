import { industries } from "@/app/data/landing";

export default function Industries() {
  return (
    <section className="quienes">
      <div className="ancho">
        <h2>Para negocios como el tuyo</h2>
        <ul>
          {industries.map((i) => (
            <li key={i.name}>
              <h3>{i.name}</h3>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
