"use client";

import EscenaRueda, { type Cuadro } from "../marca/EscenaRueda";

// Gira despacio, sigue al cursor y separa un poco sus capas al bajar.
const alCuadro: Cuadro = (e, rueda, { t, quieto }) => {
  const y = quieto ? 0 : window.scrollY / window.innerHeight;
  rueda.rotation.set(-0.16 + e.raton.sy * 0.35 + y * 0.3, -0.52 + e.raton.sx * 0.6, 0);
  rueda.children.forEach((capa, i) => {
    capa.position.z = capa.userData.base + y * i * 0.22;
    capa.rotation.z = -(t * 0.12 + y * 1.6) * (i % 2 ? -0.6 : 1);
  });
};

export default function HeroRueda() {
  return <EscenaRueda z={4.3} alCuadro={alCuadro} />;
}
