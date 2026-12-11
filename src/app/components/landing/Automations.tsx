"use client";

import { useRef, useState } from "react";
import { ArrowDown, Sparkles, Zap } from "lucide-react";
import { automations } from "@/app/data/landing";

// Pestañas accesibles: flechas izquierda/derecha cambian de automatización.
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
    <div className="grid lg:grid-cols-[280px_1fr] gap-6">
      <div
        role="tablist"
        aria-label="Ejemplos de automatizaciones"
        aria-orientation="vertical"
        className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0 -mx-6 px-6 lg:mx-0 lg:px-0"
      >
        {automations.map((item, i) => (
          <button
            key={item.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${item.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`shrink-0 text-left rounded-[3px] border px-4 py-3 text-[15px] transition-colors ${
              i === active
                ? "border-[var(--bug)] bg-[var(--ink-soft)] text-[var(--paper)]"
                : "border-[var(--line)] text-[var(--paper-dim)] hover:text-[var(--paper)]"
            }`}
          >
            <span className="font-mono text-[12px] text-[var(--accent-text)] mr-2">
              {String(i + 1).padStart(2, "0")}
            </span>
            {item.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`panel-${a.id}`}
        aria-labelledby={`tab-${a.id}`}
        key={a.id}
        className="card p-6 md:p-8 automation-panel"
      >
        <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
          <Zap className="h-4 w-4" aria-hidden="true" /> Cuando
        </p>
        <p className="mt-2 font-display text-[24px] md:text-[28px] leading-tight">{a.trigger}</p>

        <ol className="mt-6 space-y-3">
          {a.steps.map((s, i) => (
            <li key={s}>
              <div className="flex items-center gap-4 rounded-[3px] border border-[var(--line)] bg-[var(--ink)] px-4 py-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--bug)] font-mono text-[12px] text-[var(--accent-text)]">
                  {i + 1}
                </span>
                <span className="text-[15px]">{s}</span>
              </div>
              {i < a.steps.length - 1 && (
                <ArrowDown className="mx-auto my-1 h-4 w-4 text-[var(--paper-dim)]" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>

        <p className="mt-6 flex items-start gap-2 border-t border-[var(--line)] pt-5 text-[15px] text-[var(--green-light)]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {a.result}
        </p>
      </div>
    </div>
  );
}
