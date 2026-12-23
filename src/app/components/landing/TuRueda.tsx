"use client";

import { useState } from "react";
import { canto } from "@/lib/marca/rueda";
import Rueda from "../marca/Rueda";

const ejemplos = ["Pulpería La Central", "Barbería El Tajo", "Panadería Lupita", "Ferretería Rojas"];

export default function TuRueda() {
  const [texto, setTexto] = useState("Soda La Esquina");
  const [vueltas, setVueltas] = useState(0);
  const nombre = texto.trim() || "Tu negocio";

  const cambiar = (t: string) => {
    setTexto(t);
    setVueltas((v) => v + 1);
  };
  const oir = () => {
    canto(nombre);
    setVueltas((v) => v + 2);
  };

  return (
    <section id="tu-rueda" className="tuya">
      <div className="ancho">
        <div>
          <h2>Tu negocio tiene su propia rueda</h2>
          <p className="lead">
            En las carretas, el dibujo de la rueda decía de qué región venías. Escribí el nombre de tu
            negocio y mirá cómo se ve la tuya.
          </p>
          <label htmlFor="nombre-rueda">Nombre del negocio</label>
          <input
            id="nombre-rueda"
            maxLength={32}
            autoComplete="organization"
            value={texto}
            onChange={(e) => cambiar(e.target.value)}
          />
          <div className="botones">
            <button type="button" className="btn oscuro" onClick={oir}>
              Escuchar cómo suena
            </button>
            <a href="#contacto" className="btn">
              Quiero probar Deep
            </a>
          </div>
          <div className="ejemplos" role="group" aria-label="Probar con ejemplos">
            {ejemplos.map((e) => (
              <button key={e} type="button" onClick={() => cambiar(e)}>
                {e}
              </button>
            ))}
          </div>
        </div>
        <div className="placa">
          <div className="giro" style={{ transform: `rotate(${vueltas * 90}deg)` }}>
            <Rueda nombre={nombre} />
          </div>
          <strong>{nombre}</strong>
        </div>
      </div>
    </section>
  );
}
