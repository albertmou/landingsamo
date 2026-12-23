"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BotonTema from "@/app/components/marca/BotonTema";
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
import { loadCaja, saveCaja, today } from "./storage";

const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-CR", { month: "long", year: "numeric" });
};

const toneStyle: Record<Tone, { icon: typeof Info; className: string; label: string }> = {
  alert: { icon: AlertTriangle, className: "text-[var(--aviso)]", label: "Urgente" },
  warn: { icon: AlertTriangle, className: "text-[var(--aviso)]", label: "Atención" },
  info: { icon: Lightbulb, className: "text-[var(--detalle)]", label: "Sugerencia" },
  good: { icon: CircleCheck, className: "text-[var(--bien)]", label: "Bien" },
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
    setEntries(loadCaja());
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveCaja(entries);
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
    <div className="min-h-screen text-[var(--texto)]">
      <header className="sticky top-0 z-20 border-b border-[var(--linea)] bg-[var(--barra)] backdrop-blur px-6 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--texto-2)] hover:text-[var(--texto)]">
          <ArrowLeft className="h-4 w-4" /> Volver a Deep
        </Link>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Demo · control de caja</span>
          <BotonTema />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-8">
        <div>
          <h1 className="font-display !font-extrabold text-[clamp(36px,6vw,56px)] leading-[1.05] tracking-[-0.02em]">Control de ventas y gastos</h1>
          <p className="mt-4 text-[var(--texto-2)] max-w-2xl">
            Registrá lo que entra y lo que sale, y mirá tu utilidad del mes sin hojas de cálculo.
            Tus datos se guardan solo en este navegador.
          </p>
        </div>

        <section className="grid sm:grid-cols-4 gap-4">
          <Stat icon={TrendingUp} label="Ventas" value={formatColones(sales)} />
          <Stat icon={TrendingDown} label="Gastos" value={formatColones(expenses)} />
          <Stat icon={Wallet} label="Utilidad" value={formatColones(profit)} highlight={profit < 0 ? "neg" : "pos"} />
          <div className="card p-5">
            <p className="text-[13px] text-[var(--texto-2)]">{estimate ? "Margen hasta hoy" : "Margen"}</p>
            <p className="mt-1 font-semibold tabular-nums text-2xl">{margin}%</p>
            {estimate && (
              <p className="mt-1 text-[13px] text-[var(--texto-2)]">
                Estimado al cierre: <span className="tabular-nums">{Math.round(estimate.margin)}%</span>
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="consejos-titulo" className="card p-4 sm:p-6 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="consejos-titulo" className="font-display text-[26px] leading-tight flex items-center gap-3">
              <Lightbulb className="h-5 w-5 text-[var(--detalle)]" aria-hidden="true" />
              Consejos para tu negocio
            </h2>
            <p className="text-[13px] text-[var(--texto-2)]">
              Calculados con tus registros de {monthLabel(month)}
            </p>
          </div>
          <ul className="mt-5 grid gap-3" aria-live="polite">
            {insights.map((tip) => {
              const t = toneStyle[tip.tone];
              const Icon = t.icon;
              return (
                <li key={tip.id} className="flex gap-4 rounded-xl border border-[var(--linea)] bg-[var(--hueco)] p-4">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${t.className}`} aria-hidden="true" />
                  <div>
                    <p className="font-medium">
                      <span className="sr-only">{t.label}: </span>
                      {tip.title}
                    </p>
                    <p className="mt-1 text-[14px] text-[var(--texto-2)]">{tip.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12px] text-[var(--texto-2)]">
            Son consejos generales calculados con lo que registrás. No reemplazan la asesoría de tu
            contador.
          </p>
        </section>

        <form
          onSubmit={add}
          className="card p-6 grid sm:grid-cols-2 lg:grid-cols-[110px_1fr_210px_130px_160px_auto] gap-3 items-end"
        >
          <label className="text-[13px] text-[var(--texto-2)]">
            Tipo
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Entry["type"])}
              className="mt-1 w-full field p-3 rounded-xl text-sm text-[var(--texto)]"
            >
              <option value="venta">Venta</option>
              <option value="gasto">Gasto</option>
            </select>
          </label>
          <label className={`text-[13px] text-[var(--texto-2)] ${type === "venta" ? "lg:col-span-2" : ""}`}>
            Concepto
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej: compra de ingredientes"
              className="mt-1 w-full field p-3 rounded-xl text-sm text-[var(--texto)]"
            />
          </label>
          {type === "gasto" && (
            <label className="text-[13px] text-[var(--texto-2)]">
              Categoría
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1 w-full field p-3 rounded-xl text-sm text-[var(--texto)]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          <label className="text-[13px] text-[var(--texto-2)]">
            Monto (₡)
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full field p-3 rounded-xl text-sm text-[var(--texto)]"
            />
          </label>
          <label className="text-[13px] text-[var(--texto-2)]">
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full field p-3 rounded-xl text-sm text-[var(--texto)]"
            />
          </label>
          <button className="btn btn-primary px-5 py-3">
            Agregar
          </button>
        </form>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <label className="text-sm text-[var(--texto-2)] flex items-center gap-3">
              Mes
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="field p-2 rounded-xl text-[var(--texto)]"
              />
            </label>
            <button
              onClick={exportCsv}
              disabled={monthEntries.length === 0}
              className="inline-flex items-center gap-2 text-sm border border-[var(--linea)] rounded-xl px-4 py-2 hover:border-[var(--accion)] disabled:opacity-40"
            >
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
          </div>

          {monthEntries.length === 0 ? (
            <p className="card p-6 text-[var(--texto-2)] text-sm">No hay movimientos en este mes.</p>
          ) : (
            <ul className="space-y-2">
              {monthEntries.map((e) => (
                <li key={e.id} className="card p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{e.concept}</p>
                    <p className="text-[13px] text-[var(--texto-2)]">
                      {e.date}
                      {e.type === "gasto" && ` · ${e.category ?? "Otros"}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`font-semibold tabular-nums ${e.type === "venta" ? "text-[var(--bien)]" : "text-[var(--texto)]"}`}>
                      {e.type === "venta" ? "+" : "−"}
                      {formatColones(e.amount)}
                    </span>
                    <button
                      aria-label={`Eliminar ${e.concept}`}
                      onClick={() => setEntries((list) => list.filter((x) => x.id !== e.id))}
                      className="text-[var(--texto-2)] hover:text-[var(--texto)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-[13px] text-[var(--texto-2)]">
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
      <p className="text-[13px] text-[var(--texto-2)] flex items-center gap-2">
        <Icon className="h-4 w-4 text-[var(--detalle)]" /> {label}
      </p>
      <p
        className={`mt-1 font-semibold tabular-nums text-2xl ${
          highlight === "neg" ? "text-[var(--texto)]" : highlight === "pos" ? "text-[var(--bien)]" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}
