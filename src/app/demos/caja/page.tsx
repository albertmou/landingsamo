"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CircleCheck,
  Download,
  Info,
  Lightbulb,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatColones } from "@/app/data/menu";
import {
  analyze,
  estimateClose,
  EXPENSE_CATEGORIES,
  type Entry,
  type ExpenseCategory,
  type Tone,
} from "./insights";

// v2: los gastos llevan categoría y el ejemplo cubre seis semanas.
const STORAGE_KEY = "deep-caja-demo-v2";
// Clave anterior (sin categorías). Si existe, sus registros se cargan una vez
// y los gastos sin categoría cuentan como "Otros".
const LEGACY_STORAGE_KEY = "deep-caja-demo";
// Fecha local (YYYY-MM-DD). toISOString() usa UTC y en Costa Rica (UTC-6)
// adelantaba el día a partir de las 6 p. m.
const localDate = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const today = () => localDate(new Date());
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDate(d);
};

const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-CR", { month: "long", year: "numeric" });
};

// Seis semanas de una soda ficticia, relativas a hoy, para que los consejos
// tengan con qué trabajar (incluida la comparación con el mes anterior).
const sample = (): Entry[] => {
  const list: Entry[] = [];
  let i = 0;
  const add = (type: Entry["type"], concept: string, amount: number, offset: number, category?: ExpenseCategory) => {
    if (offset < 0) return;
    list.push({ id: `s${i++}`, type, concept, amount, date: daysAgo(offset), category });
  };
  // Ventas diarias: más altas el fin de semana y con una leve mejora reciente.
  for (let d = 0; d <= 42; d++) {
    const day = new Date();
    day.setDate(day.getDate() - d);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const base = weekend ? 82000 : 58000;
    const trend = 1 + (42 - d) * 0.002;
    const wiggle = ((d * 37) % 11) * 900;
    add("venta", "Ventas del día", Math.round((base * trend + wiggle) / 100) * 100, d);
  }
  [182000, 176000, 171000, 158000, 152000, 149000].forEach((amount, w) =>
    add("gasto", "Compra de insumos", amount, w * 7 + 1, "Insumos y mercadería"),
  );
  add("gasto", "Pago de planilla", 300000, 10, "Planilla");
  add("gasto", "Pago de planilla", 300000, 40, "Planilla");
  add("gasto", "Alquiler del local", 180000, 12, "Alquiler");
  add("gasto", "Alquiler del local", 180000, 42, "Alquiler");
  add("gasto", "Luz y agua", 38500, 5, "Servicios (luz, agua, gas, internet)");
  add("gasto", "Luz y agua", 36200, 35, "Servicios (luz, agua, gas, internet)");
  add("gasto", "Cilindro de gas", 9500, 3, "Servicios (luz, agua, gas, internet)");
  [["Bolsas", 2500], ["Hielo", 3000], ["Servilletas", 1800], ["Café para el local", 1500], ["Pasajes", 2000]].forEach(
    ([concept, amount], k) => add("gasto", concept as string, amount as number, 2 + k * 2, "Otros"),
  );
  return list;
};

const toneStyle: Record<Tone, { icon: typeof Info; className: string; label: string }> = {
  alert: { icon: AlertTriangle, className: "text-[var(--warn)]", label: "Urgente" },
  warn: { icon: AlertTriangle, className: "text-[var(--warn)]", label: "Atención" },
  info: { icon: Lightbulb, className: "text-[var(--accent-text)]", label: "Sugerencia" },
  good: { icon: CircleCheck, className: "text-[var(--green-light)]", label: "Bien" },
};

export default function CajaDemoPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [type, setType] = useState<Entry["type"]>("venta");
  const [concept, setConcept] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Insumos y mercadería");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(today().slice(0, 7));

  useEffect(() => {
    // La página se prerenderiza en el servidor, donde no existe localStorage:
    // los datos solo se pueden leer después de montar en el navegador.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      const saved: unknown = raw ? JSON.parse(raw) : null;
      setEntries(Array.isArray(saved) ? (saved as Entry[]) : sample());
    } catch {
      setEntries(sample());
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      /* almacenamiento no disponible: la demo sigue funcionando en memoria */
    }
  }, [entries, ready]);

  const monthEntries = useMemo(
    () => entries.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)),
    [entries, month],
  );
  const sales = monthEntries.filter((e) => e.type === "venta").reduce((s, e) => s + e.amount, 0);
  const expenses = monthEntries.filter((e) => e.type === "gasto").reduce((s, e) => s + e.amount, 0);
  const profit = sales - expenses;
  const margin = sales > 0 ? Math.round((profit / sales) * 100) : 0;
  const insights = useMemo(() => analyze(entries, month, today()), [entries, month]);
  // A mitad de mes el margen real baja por los pagos fijos ya hechos; los
  // consejos usan el estimado al cierre, así que la tarjeta muestra ambos.
  const estimate = useMemo(() => estimateClose(entries, month, today()), [entries, month]);

  const add = (ev: React.FormEvent) => {
    ev.preventDefault();
    const value = Number(amount);
    if (!concept.trim() || !Number.isFinite(value) || value <= 0) return;
    setEntries((list) => [
      {
        id: crypto.randomUUID(),
        type,
        concept: concept.trim(),
        amount: value,
        date,
        ...(type === "gasto" ? { category } : {}),
      },
      ...list,
    ]);
    setConcept("");
    setAmount("");
  };

  const exportCsv = () => {
    const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = [
      "fecha,tipo,categoria,concepto,monto",
      ...monthEntries.map((e) =>
        [e.date, e.type, escape(e.type === "gasto" ? e.category ?? "Otros" : ""), escape(e.concept), e.amount].join(","),
      ),
    ];
    // El BOM (\uFEFF) hace que Excel lea el archivo como UTF-8 y muestre bien
    // los acentos y el símbolo ₡.
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `caja-${month}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revocar en el siguiente ciclo: hacerlo de inmediato puede cortar la descarga.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="min-h-screen text-[var(--paper)] font-body">
      <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[rgba(10,10,11,0.8)] backdrop-blur px-6 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--paper-dim)] hover:text-[var(--paper)]">
          <ArrowLeft className="h-4 w-4" /> Volver a Deep
        </Link>
        <span className="eyebrow !tracking-[0.2em] !text-[11px]">Demo · control de caja</span>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-8">
        <div>
          <h1 className="font-display font-light text-[clamp(36px,6vw,56px)] leading-[1.05] tracking-[-0.02em]">Control de ventas y gastos</h1>
          <p className="mt-4 text-[var(--paper-dim)] max-w-2xl">
            Registra lo que entra y lo que sale, y mira tu utilidad del mes sin hojas de cálculo.
            Tus datos se guardan solo en este navegador.
          </p>
        </div>

        <section className="grid sm:grid-cols-4 gap-4">
          <Stat icon={TrendingUp} label="Ventas" value={formatColones(sales)} />
          <Stat icon={TrendingDown} label="Gastos" value={formatColones(expenses)} />
          <Stat icon={Wallet} label="Utilidad" value={formatColones(profit)} highlight={profit < 0 ? "neg" : "pos"} />
          <div className="card p-5">
            <p className="text-xs text-[var(--paper-dim)]">{estimate ? "Margen hasta hoy" : "Margen"}</p>
            <p className="mt-1 font-mono text-2xl">{margin}%</p>
            {estimate && (
              <p className="mt-1 text-xs text-[var(--paper-dim)]">
                Estimado al cierre: <span className="font-mono">{Math.round(estimate.margin)}%</span>
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="consejos-titulo" className="card p-4 sm:p-6 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="consejos-titulo" className="font-display text-[26px] leading-tight flex items-center gap-3">
              <Lightbulb className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
              Consejos para tu negocio
            </h2>
            <p className="text-[13px] text-[var(--paper-dim)]">
              Calculados con tus registros de {monthLabel(month)}
            </p>
          </div>
          <ul className="mt-5 grid gap-3" aria-live="polite">
            {insights.map((tip) => {
              const t = toneStyle[tip.tone];
              const Icon = t.icon;
              return (
                <li key={tip.id} className="flex gap-4 rounded-[3px] border border-[var(--line)] bg-[var(--ink)] p-4">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${t.className}`} aria-hidden="true" />
                  <div>
                    <p className="font-medium">
                      <span className="sr-only">{t.label}: </span>
                      {tip.title}
                    </p>
                    <p className="mt-1 text-[14px] text-[var(--paper-dim)]">{tip.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12px] text-[var(--paper-dim)]">
            Son consejos generales calculados con lo que registras. No reemplazan la asesoría de tu
            contador.
          </p>
        </section>

        <form
          onSubmit={add}
          className="card p-6 grid sm:grid-cols-2 lg:grid-cols-[110px_1fr_210px_130px_160px_auto] gap-3 items-end"
        >
          <label className="text-xs text-[var(--paper-dim)]">
            Tipo
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Entry["type"])}
              className="mt-1 w-full field p-3 rounded-[3px] text-sm text-[var(--paper)]"
            >
              <option value="venta">Venta</option>
              <option value="gasto">Gasto</option>
            </select>
          </label>
          <label className={`text-xs text-[var(--paper-dim)] ${type === "venta" ? "lg:col-span-2" : ""}`}>
            Concepto
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej: compra de ingredientes"
              className="mt-1 w-full field p-3 rounded-[3px] text-sm text-[var(--paper)]"
            />
          </label>
          {type === "gasto" && (
            <label className="text-xs text-[var(--paper-dim)]">
              Categoría
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1 w-full field p-3 rounded-[3px] text-sm text-[var(--paper)]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          <label className="text-xs text-[var(--paper-dim)]">
            Monto (₡)
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full field p-3 rounded-[3px] text-sm text-[var(--paper)]"
            />
          </label>
          <label className="text-xs text-[var(--paper-dim)]">
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full field p-3 rounded-[3px] text-sm text-[var(--paper)]"
            />
          </label>
          <button className="btn btn-primary px-5 py-3">
            Agregar
          </button>
        </form>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <label className="text-sm text-[var(--paper-dim)] flex items-center gap-3">
              Mes
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="field p-2 rounded-[3px] text-[var(--paper)]"
              />
            </label>
            <button
              onClick={exportCsv}
              disabled={monthEntries.length === 0}
              className="inline-flex items-center gap-2 text-sm border border-[var(--line)] rounded-[3px] px-4 py-2 hover:border-[var(--bug)] disabled:opacity-40"
            >
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
          </div>

          {monthEntries.length === 0 ? (
            <p className="card p-6 text-[var(--paper-dim)] text-sm">No hay movimientos en este mes.</p>
          ) : (
            <ul className="space-y-2">
              {monthEntries.map((e) => (
                <li key={e.id} className="card p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{e.concept}</p>
                    <p className="text-xs text-[var(--paper-dim)]">
                      {e.date}
                      {e.type === "gasto" && ` · ${e.category ?? "Otros"}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`font-mono ${e.type === "venta" ? "text-[var(--green-light)]" : "text-[var(--paper)]"}`}>
                      {e.type === "venta" ? "+" : "−"}
                      {formatColones(e.amount)}
                    </span>
                    <button
                      aria-label={`Eliminar ${e.concept}`}
                      onClick={() => setEntries((list) => list.filter((x) => x.id !== e.id))}
                      className="text-[var(--paper-dim)] hover:text-[var(--paper)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-xs text-[var(--paper-dim)]">
          Demo de Deep. La versión para clientes suma usuarios, respaldo en la nube, reportes
          mensuales y cierre de caja.
        </p>
      </main>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  highlight?: "pos" | "neg";
}) {
  return (
    <div className="card p-5">
      <p className="text-xs text-[var(--paper-dim)] flex items-center gap-2">
        <Icon className="h-4 w-4 text-[var(--accent-text)]" /> {label}
      </p>
      <p
        className={`mt-1 font-mono text-2xl ${
          highlight === "neg" ? "text-[var(--paper)]" : highlight === "pos" ? "text-[var(--green-light)]" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}
