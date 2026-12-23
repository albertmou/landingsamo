"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { modules } from "@/app/data/landing";
import EscenaRueda, { type Cuadro } from "../marca/EscenaRueda";

const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

// La rueda se desarma al bajar: cada capa es un módulo, de la calle (pedidos)
// hacia el centro (caja). El orden de `modules` es el orden de las capas.
export default function Modules() {
  const [activa, setActiva] = useState(0);
  const lista = useRef<HTMLDivElement>(null);
  const avance = useRef(0); // 0 a 6: módulo que se está leyendo
  const entrada = useRef(0); // 0 a 1: qué tan desarmada está la rueda

  useEffect(() => {
    let raf = 0;
    const medir = () => {
      raf = 0;
      if (!lista.current) return;
      const { top, height } = lista.current.getBoundingClientRect();
      const alto = window.innerHeight;
      // En el celular la rueda tapa la parte de arriba: la lectura va más abajo.
      const guia = alto * (window.innerWidth > 860 ? 0.5 : 0.72);
      avance.current = entre(((guia - top) / height) * modules.length, 0, modules.length - 0.001);
      entrada.current = entre((alto - top) / (alto * 0.8), 0, 1);
      setActiva(Math.floor(avance.current));
    };
    const pedir = () => {
      raf ||= requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      cancelAnimationFrame(raf);
    };
  }, []);

  const suave = useRef({ abre: 0, giro: 0, sale: modules.map(() => 0) });
  const alCuadro = useCallback<Cuadro>((e, rueda, { t, dt, quieto }) => {
    const s = suave.current;
    const k = quieto ? 1 : 1 - Math.exp(-dt * 6);
    const cual = Math.floor(avance.current);
    s.abre += (entrada.current - s.abre) * k;
    s.giro += (avance.current - s.giro) * k;
    const escala = Math.min(1, e.cam.aspect / 1.2);
    rueda.scale.setScalar(escala);
    rueda.rotation.set(-0.3 * s.abre + e.raton.sy * 0.2, -0.95 * s.abre + e.raton.sx * 0.3, 0);
    rueda.position.x = s.abre * 0.3 * escala;
    rueda.children.forEach((capa, i) => {
      s.sale[i] += ((i === cual ? 1 : 0) - s.sale[i]) * k;
      capa.position.z = capa.userData.base + s.abre * (i - 2) * 0.44;
      capa.position.y = s.sale[i] * 0.34 * s.abre;
      capa.scale.setScalar(1 + s.sale[i] * 0.14);
      capa.rotation.z = -s.giro * 0.5 + (i % 2 ? t : -t) * 0.08;
    });
  }, []);

  return (
    <section id="soluciones" className="piezas">
      <div className="ancho">
        <h2>Seis piezas que giran juntas</h2>
        <p className="lead" style={{ marginTop: 16 }}>
          Empezá con lo que más te duele y sumá las demás cuando las necesités. Un pedido actualiza
          la caja, el inventario y tus clientes.
        </p>
        <div className="cols">
          <div className="pegada">
            <EscenaRueda z={5.5} alCuadro={alCuadro} />
          </div>
          <div ref={lista}>
            {modules.map((m, i) => (
              <article key={m.key} className={`pieza ${i === activa ? "activa" : ""}`}>
                <h3>{m.name}</h3>
                <p>{m.pitch}</p>
                <ul>
                  {m.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <div className={`estado ${m.demo ? "hoy" : ""}`}>
                  {m.demo ? <Link href={m.demo}>Probar la demo</Link> : m.status}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
