import { AlertTriangle, BellRing, Check, MessageCircle, Send } from "lucide-react";

// Ilustración del panel de Deep con un negocio ficticio. No son datos reales.
const stats = [
  { label: "Ventas de hoy", value: "₡182 500" },
  { label: "Pedidos", value: "37" },
  { label: "Utilidad del mes", value: "₡1 264 000" },
];

const feed = [
  { icon: MessageCircle, text: "Pedido #128 por WhatsApp", meta: "₡6 300", tone: "accent" },
  { icon: Check, text: "Venta registrada en caja", meta: "Automático", tone: "ok" },
  { icon: AlertTriangle, text: "Pan de hamburguesa: quedan 8", meta: "Stock bajo", tone: "warn" },
  { icon: Send, text: "Orden de compra a Distribuidora Central", meta: "Enviada", tone: "accent" },
  { icon: BellRing, text: "Recordatorio a 4 clientes frecuentes", meta: "Campaña", tone: "accent" },
] as const;

const toneClass = {
  accent: "text-[var(--accent-text)]",
  ok: "text-[var(--green-light)]",
  warn: "text-[var(--warn)]",
};

export default function HeroPanel() {
  return (
    <figure
      className="card overflow-hidden shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)]"
      aria-label="Ejemplo del panel de Deep para una soda ficticia"
    >
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
        <div>
          <p className="text-[13px] text-[var(--paper-dim)]">Soda La Esquina</p>
          <p className="font-display text-[20px] leading-tight">Hoy, en piloto automático</p>
        </div>
        <span className="flex items-center gap-2 whitespace-nowrap text-[12px] text-[var(--green-light)]">
          <span className="relative flex h-2 w-2">
            <span className="live-ping absolute inline-flex h-full w-full rounded-full bg-[var(--green-light)] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--green-light)]" />
          </span>
          En vivo
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-px bg-[var(--line)] border-b border-[var(--line)]">
        {stats.map((s) => (
          <div key={s.label} className="bg-[var(--ink-soft)] px-3 sm:px-4 py-4">
            <dt className="text-[11px] uppercase tracking-[0.12em] text-[var(--paper-dim)]">{s.label}</dt>
            <dd className="mt-1 font-mono text-[13px] sm:text-[17px] tabular-nums whitespace-nowrap">{s.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="divide-y divide-[var(--line)]">
        {feed.map(({ icon: Icon, text, meta, tone }, i) => (
          <li
            key={text}
            className="feed-item flex items-center gap-3 px-5 py-3.5"
            style={{ animationDelay: `${300 + i * 450}ms` }}
          >
            <Icon className={`h-4 w-4 shrink-0 ${toneClass[tone]}`} aria-hidden="true" />
            <span className="flex-1 text-[14px] truncate">{text}</span>
            <span className="text-[12px] text-[var(--paper-dim)] whitespace-nowrap">{meta}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
