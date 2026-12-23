import HeroRueda from "./HeroRueda";

const promesas = ["3 meses gratis para pilotos", "Sin contrato", "Desde tu celular"];

// Cerros del Valle Central, de lejos a cerca. Cada uno sube a su ritmo.
const cerros = [
  { color: "#86C3CF", sube: 0.32, d: "M0 170C140 120 240 40 380 70S620 150 760 90 980 10 1120 50 1330 130 1440 100V300H0Z" },
  { color: "#3E9A7E", sube: 0.18, d: "M0 210C160 150 300 200 460 160S760 90 920 150 1240 230 1440 150V300H0Z" },
  { color: "#1F7A54", sube: 0.05, d: "M0 262C220 200 420 270 660 240S1080 190 1440 250V300H0Z" },
];

export default function Hero() {
  return (
    <section className="heroe">
      <div className="cerros" aria-hidden="true">
        {cerros.map((c) => (
          <svg key={c.color} viewBox="0 0 1440 300" preserveAspectRatio="none" data-sube={c.sube}>
            <path fill={c.color} d={c.d} />
          </svg>
        ))}
      </div>
      <div className="ancho">
        <div>
          <h1>Hacé que tu negocio ruede solo</h1>
          <p className="lead">
            Pedidos por WhatsApp, caja e inventario en un solo lugar. Hecho para sodas, pulperías,
            salones y los negocios de tu pueblo.
          </p>
          <div className="botones">
            <a href="#contacto" className="btn btn-primary">
              Quiero ser negocio piloto
            </a>
            <a href="#demos" className="btn">
              Ver las demos
            </a>
          </div>
          <ul className="promesas">
            {promesas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        {/* Avisos de un negocio ficticio, para mostrar qué hace Deep. No son datos reales. */}
        <div className="marco" role="img" aria-label="Rueda de carreta con avisos de ejemplo: un pedido por WhatsApp, un producto por acabarse y las ventas del día">
          <HeroRueda />
          <div className="ficha vidrio f1" data-sube="-0.09">
            <b>Pedido #128</b>₡6 300 por WhatsApp
          </div>
          <div className="ficha vidrio f2" data-sube="-0.16">
            <b>Te quedan 8 panes</b>¿Pedimos más?
          </div>
          <div className="ficha vidrio f3" data-sube="-0.05">
            <b>₡182 500</b>Ventas de hoy
          </div>
        </div>
      </div>
    </section>
  );
}
