"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { automations } from "@/app/data/landing";
import Rueda from "../marca/Rueda";

// Pestañas accesibles: las flechas cambian de automatización.
export default function Automations() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const a = automations[active];

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + automations.length) % automations.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="automatizaciones" className="solas">
      <div className="ancho">
        <h2>Pasa algo en tu negocio y Deep hace el resto</h2>
        <p className="lead nota-solas">
          Probalo en el <Link href="/demos/panel">panel del día</Link>. Los mensajes los enviás vos con un
          toque; el envío sin tocar nada todavía está en desarrollo.
        </p>
        <div className="caja">
          <div role="tablist" aria-label="Ejemplos de automatizaciones" aria-orientation="vertical" className="pestanas">
            {automations.map((item, i) => (
              <button
                key={item.id}
                type="button"
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={i === active}
                aria-controls="panel-automatizacion"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={i === active ? "hundido" : "relieve"}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id="panel-automatizacion"
            aria-labelledby={`tab-${a.id}`}
            tabIndex={0}
            key={a.id}
            className="camino anima"
          >
            <h3>{a.trigger}</h3>
            <ol>
              {a.steps.map((s, i) => (
                <li key={s} style={{ "--i": i } as React.CSSProperties}>
                  <Rueda nombre={s} />
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="fin">{a.result}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
