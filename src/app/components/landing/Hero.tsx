import HeroRueda from "./HeroRueda";

const promesas = ["3 meses gratis para los primeros negocios", "Sin contrato", "Te ayudamos a empezar"];

// Cerros del Valle Central, de lejos a cerca. Cada uno sube a su ritmo.
const cerros = [
  { clase: "c1", sube: 0.32, d: "M0 170C140 120 240 40 380 70S620 150 760 90 980 10 1120 50 1330 130 1440 100V300H0Z" },
  { clase: "c2", sube: 0.18, d: "M0 210C160 150 300 200 460 160S760 90 920 150 1240 230 1440 150V300H0Z" },
  { clase: "c3", sube: 0.05, d: "M0 262C220 200 420 270 660 240S1080 190 1440 250V300H0Z" },
];

export default function Hero() {
  return (
    <section className="heroe">
      <div className="cerros" aria-hidden="true">
        {cerros.map((c) => (
          <svg key={c.clase} className={c.clase} viewBox="0 0 1440 300" preserveAspectRatio="none" data-sube={c.sube}>
            <path d={c.d} />
          </svg>
        ))}
      </div>
      <div className="ancho">
        <div>
          <h1>Que tu negocio ruede sin enredos</h1>
          <p className="lead">
            Recibí pedidos por WhatsApp, llevá la caja y controlá el inventario desde el celular.
            Hecho en Costa Rica para sodas, pulperías, salones y otros negocios de barrio.
          </p>
          <div className="botones">
            <a href="#contacto" className="btn btn-primary">
              Probar gratis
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
