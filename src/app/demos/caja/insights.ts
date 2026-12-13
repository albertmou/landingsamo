// Análisis de la caja: convierte ventas y gastos registrados en consejos
// concretos. Son reglas simples y explicables (nada de IA): cada consejo
// se puede verificar con los mismos números que ve el dueño del negocio.

export const EXPENSE_CATEGORIES = [
  "Insumos y mercadería",
  "Planilla",
  "Alquiler",
  "Servicios (luz, agua, gas, internet)",
  "Transporte",
  "Publicidad",
  "Mantenimiento",
  "Otros",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type Entry = {
  id: string;
  type: "venta" | "gasto";
  concept: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category?: ExpenseCategory; // solo gastos; los registros viejos no la tienen
};

export type Tone = "alert" | "warn" | "info" | "good";

export type Insight = {
  id: string;
  tone: Tone;
  title: string;
  text: string;
};

const TONE_ORDER: Record<Tone, number> = { alert: 0, warn: 1, info: 2, good: 3 };

// Un gasto "hormiga": pequeño por sí solo, pero que sumado se nota.
const SMALL_EXPENSE = 5000;
// Solo vale la pena avisar si juntos pesan al menos esto del total de gastos.
const SMALL_SHARE = 0.05;

// Gastos que suelen pagarse una vez al mes: al proyectar el cierre no se
// multiplican, solo se proyectan los variables (insumos, servicios, etc.).
const FIXED: ExpenseCategory[] = ["Alquiler", "Planilla", "Publicidad", "Mantenimiento"];
const MAX_INSIGHTS = 5;

const colones = (n: number) => `₡${Math.round(n).toLocaleString("es-CR")}`;
const pct = (n: number) => `${Math.round(n)}%`;
const round100 = (n: number) => Math.round(n / 100) * 100;

const daysInMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};

const previousMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const dayOf = (date: string) => Number(date.slice(8, 10));

const sum = (list: Entry[]) => list.reduce((s, e) => s + e.amount, 0);

const categoryOf = (e: Entry): ExpenseCategory => e.category ?? "Otros";

// Consejo según la categoría que más pesa en los gastos.
const categoryTip: Record<ExpenseCategory, string> = {
  "Insumos y mercadería":
    "Compara precios con otro proveedor y compra por volumen lo que más usas. Bajar un 5% aquí se nota directo en la utilidad.",
  Planilla: "Revisa si los turnos coinciden con las horas de más venta.",
  Alquiler: "Es un costo fijo: si no se puede bajar, la meta es vender más en el mismo espacio.",
  "Servicios (luz, agua, gas, internet)":
    "Revisa equipos encendidos sin uso, fugas y si tu plan de internet o teléfono es el adecuado.",
  Transporte: "Agrupa compras y entregas por zona para hacer menos viajes.",
  Publicidad: "Anota cuántas ventas trae cada promoción para invertir solo en lo que funciona.",
  Mantenimiento: "Un mantenimiento preventivo suele salir más barato que una reparación de emergencia.",
  Otros: "Clasifica esos gastos en una categoría concreta para entender mejor a dónde va el dinero.",
};

// Días mínimos de un mes en curso para estimar el cierre. Antes de eso,
// los pagos fijos del inicio de mes pesan demasiado para juzgar el mes.
const MIN_DAYS_TO_PROJECT = 5;

export type Estimate = { sales: number; profit: number; margin: number };

/**
 * Estima cómo cerraría un mes en curso: ventas y gastos variables siguen el
 * ritmo actual y los fijos se cuentan una vez. Devuelve null si el mes ya
 * cerró, si van menos de 5 días o si no hay ventas registradas.
 */
export function estimateClose(entries: Entry[], month: string, today: string): Estimate | null {
  if (!today.startsWith(month)) return null;
  const totalDays = daysInMonth(month);
  const elapsed = dayOf(today);
  const current = entries.filter((e) => e.date.startsWith(month));
  const totalSales = sum(current.filter((e) => e.type === "venta"));
  if (elapsed < MIN_DAYS_TO_PROJECT || elapsed >= totalDays || totalSales <= 0) return null;
  const expenses = current.filter((e) => e.type === "gasto");
  const fixed = sum(expenses.filter((e) => FIXED.includes(categoryOf(e))));
  const factor = totalDays / elapsed;
  const sales = totalSales * factor;
  const profit = sales - (fixed + (sum(expenses) - fixed) * factor);
  return { sales, profit, margin: (profit / sales) * 100 };
}

/**
 * Analiza un mes y devuelve hasta 5 consejos, los más urgentes primero.
 * `today` (YYYY-MM-DD) permite comparar de forma justa un mes en curso.
 */
export function analyze(entries: Entry[], month: string, today: string): Insight[] {
  const out: Insight[] = [];
  const isCurrent = today.startsWith(month);
  const totalDays = daysInMonth(month);
  const elapsed = isCurrent ? dayOf(today) : totalDays;

  const current = entries.filter((e) => e.date.startsWith(month));
  const sales = current.filter((e) => e.type === "venta");
  const expenses = current.filter((e) => e.type === "gasto");
  const totalSales = sum(sales);
  const totalExpenses = sum(expenses);
  const profit = totalSales - totalExpenses;
  const margin = totalSales > 0 ? (profit / totalSales) * 100 : 0;

  if (current.length === 0) {
    return [
      {
        id: "empty",
        tone: "info",
        title: "Registra tus movimientos para recibir consejos",
        text: "Anota tus ventas y tus gastos con su categoría. Con unos pocos registros ya podemos decirte cómo va tu negocio.",
      },
    ];
  }

  // Gastos por categoría, de mayor a menor.
  const byCategory = new Map<ExpenseCategory, number>();
  for (const e of expenses) byCategory.set(categoryOf(e), (byCategory.get(categoryOf(e)) ?? 0) + e.amount);
  const ranked = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const [topCat, topAmount] = ranked[0] ?? [undefined, 0];

  // Proyección del cierre (mes en curso con al menos 5 días de datos).
  // Ventas y gastos variables siguen el ritmo actual; los fijos se cuentan una vez.
  const estimate = estimateClose(entries, month, today);
  const canProject = estimate !== null;
  // Primeros días del mes en curso: aún no hay estimación y los pagos fijos
  // del inicio (alquiler, planilla) hacen ver el mes peor de lo que es.
  const earlyMonth = isCurrent && elapsed < MIN_DAYS_TO_PROJECT;
  const fixed = sum(expenses.filter((e) => FIXED.includes(categoryOf(e))));
  const projSales = estimate?.sales ?? totalSales;
  const projProfit = estimate?.profit ?? profit;
  // En un mes en curso, margen y pérdida se juzgan con el cierre estimado:
  // a mitad de mes el alquiler y la planilla ya pagados hunden el margen real.
  const evalProfit = projProfit;
  const evalMargin = estimate?.margin ?? margin;
  const marginLabel = canProject ? "margen estimado al cierre" : "margen";
  const revisar = topCat ? ` Empieza por revisar ${topCat.toLowerCase()}, que suma ${colones(topAmount)}.` : "";

  // 1. Ventas y resultado del mes
  if (totalSales === 0 && totalExpenses > 0) {
    out.push({
      id: "no-sales",
      tone: "warn",
      title: "Hay gastos, pero ninguna venta registrada",
      text: `Llevas ${colones(totalExpenses)} en gastos este mes. Si sí vendiste, regístralo para que la utilidad sea real.`,
    });
  } else if (earlyMonth) {
    // Sin estimación todavía: ni alarmas de pérdida ni juicios de margen.
    if (profit < 0) {
      out.push({
        id: "early-negative",
        tone: "info",
        title: "Por ahora vas en negativo, pero es pronto para juzgar el mes",
        text:
          fixed > 0
            ? `Ya pagaste ${colones(fixed)} en gastos fijos como alquiler o planilla, que se cubren con las ventas del resto del mes. Desde el día ${MIN_DAYS_TO_PROJECT} te mostramos cómo cerrarías.`
            : `Con tan pocos días registrados todavía no se puede estimar el mes. Desde el día ${MIN_DAYS_TO_PROJECT} te mostramos cómo cerrarías.`,
      });
    }
  } else if (evalProfit < 0) {
    out.push({
      id: "loss",
      tone: "alert",
      title: canProject
        ? "A este ritmo cerrarías el mes en pérdida"
        : isCurrent
          ? "Por ahora vas en pérdida"
          : "Este mes cerró en pérdida",
      text: canProject
        ? `La estimación es una pérdida de ${colones(round100(-projProfit))}.${revisar}`
        : `Los gastos superan las ventas por ${colones(-profit)}.${revisar}`,
    });
  } else {
    if (profit < 0) {
      out.push({
        id: "temp-negative",
        tone: "info",
        title: "Por ahora vas en negativo, pero cerrarías con utilidad",
        text: `Ya pagaste gastos fijos como alquiler o planilla. Si las ventas siguen así, cerrarías con utilidad de ${colones(
          round100(projProfit),
        )}.`,
      });
    }
    if (totalSales > 0 && evalMargin < 10) {
      out.push({
        id: "low-margin",
        tone: "warn",
        title: `Tu ${marginLabel} es bajo: ${pct(evalMargin)}`,
        text: `De cada ₡1 000 que vendes te quedarían ${colones(evalMargin * 10)}. Revisa si tus precios cubren el costo de lo que vendes.`,
      });
    } else if (evalMargin >= 30) {
      out.push({
        id: "good-margin",
        tone: "good",
        title: `Buen ${marginLabel}: ${pct(evalMargin)}`,
        text: `De cada ₡1 000 que vendes te quedan ${colones(evalMargin * 10)}. Mantener los costos bajo control es lo que sostiene este resultado.`,
      });
    }
  }

  // 2. Comparación con los mismos días del mes anterior
  const prevMonth = previousMonth(month);
  const prevAll = entries.filter((e) => e.date.startsWith(prevMonth));
  const prev = prevAll.filter((e) => dayOf(e.date) <= elapsed);
  // Solo se compara si el mes anterior se registró desde su primera semana;
  // si no, la comparación saldría inflada por falta de datos.
  const prevTracked = prevAll.length > 0 && Math.min(...prevAll.map((e) => dayOf(e.date))) <= 7;
  const prevSales = sum(prev.filter((e) => e.type === "venta"));
  const prevExpenses = sum(prev.filter((e) => e.type === "gasto"));
  const range = isCurrent ? "los mismos días del mes pasado" : "el mes pasado";
  if (prevTracked && prevSales > 0 && totalSales > 0) {
    const salesChange = ((totalSales - prevSales) / prevSales) * 100;
    const expChange = prevExpenses > 0 ? ((totalExpenses - prevExpenses) / prevExpenses) * 100 : 0;
    if (prevExpenses > 0 && expChange - salesChange >= 10 && expChange > 0) {
      out.push({
        id: "expenses-outpace",
        tone: "warn",
        title: "Los gastos crecen más rápido que las ventas",
        text: `Comparado con ${range}, los gastos subieron ${pct(expChange)} y las ventas ${pct(salesChange)}. Si sigue así, la utilidad se va a encoger.`,
      });
    } else if (salesChange <= -10) {
      out.push({
        id: "sales-down",
        tone: "warn",
        title: `Las ventas bajaron ${pct(-salesChange)}`,
        text: `Comparado con ${range}. Revisa si cambió algo: horarios, precios, competencia o clientes frecuentes que dejaron de venir.`,
      });
    } else if (salesChange >= 10) {
      out.push({
        id: "sales-up",
        tone: "good",
        title: `Las ventas subieron ${pct(salesChange)}`,
        text: `Comparado con ${range}. Identifica qué lo causó (una promoción, un producto nuevo, la temporada) para repetirlo.`,
      });
    }
  }

  // 3. Categoría que concentra los gastos
  if (topCat && totalExpenses > 0) {
    const share = (topAmount / totalExpenses) * 100;
    // El alquiler se paga una vez: en un mes en curso se compara con las ventas
    // estimadas del mes completo, y en los primeros días no se juzga.
    const rentShare =
      !earlyMonth && projSales > 0 ? ((byCategory.get("Alquiler") ?? 0) / projSales) * 100 : 0;
    if (rentShare >= 15) {
      out.push({
        id: "rent",
        tone: "warn",
        title: canProject
          ? `El alquiler se llevaría el ${pct(rentShare)} de tus ventas del mes`
          : `El alquiler se lleva el ${pct(rentShare)} de tus ventas`,
        text: `Como referencia general, conviene que no pase del 10% al 15% de las ventas. ${categoryTip.Alquiler}`,
      });
    } else if (share >= 40 && expenses.length >= 3) {
      out.push({
        id: "concentration",
        tone: "info",
        title: `${topCat} es el ${pct(share)} de tus gastos`,
        text: `Suma ${colones(topAmount)} este mes. ${categoryTip[topCat]}`,
      });
    }
  }

  // 4. Gastos hormiga
  const small = expenses.filter((e) => e.amount < SMALL_EXPENSE);
  const smallTotal = sum(small);
  if (small.length >= 5 && smallTotal / totalExpenses >= SMALL_SHARE) {
    out.push({
      id: "small-expenses",
      tone: "info",
      title: `${small.length} gastos pequeños suman ${colones(smallTotal)}`,
      text: `Son el ${pct((smallTotal / totalExpenses) * 100)} de tus gastos. Uno a uno no se notan; juntos, sí. Revisa cuáles se pueden comprar por mayor o eliminar.`,
    });
  }

  // 5. Constancia del registro (solo mes en curso)
  if (isCurrent && sales.length > 0) {
    const lastSaleDay = Math.max(...sales.map((e) => dayOf(e.date)));
    const gap = elapsed - lastSaleDay;
    if (gap >= 4) {
      out.push({
        id: "stale",
        tone: "info",
        title: `No registras ventas desde hace ${gap} días`,
        text: "Anotar todos los días hace que estos consejos y tu utilidad sean confiables.",
      });
    }
  }

  // 6. Proyección del cierre (si no la dijo ya el aviso de pérdida)
  if (canProject && evalProfit >= 0) {
    out.push({
      id: "projection",
      tone: "info",
      title: "Así cerrarías el mes a este ritmo",
      text: `Ventas de ${colones(round100(projSales))} y utilidad de ${colones(
        round100(projProfit),
      )}. Estimación con lo registrado hasta hoy; alquiler, planilla, publicidad y mantenimiento se cuentan una sola vez.`,
    });
  }

  // 7. Venta diaria necesaria para cubrir gastos (si hay pérdida o margen bajo).
  // Los gastos variables se proyectan al mes completo y los fijos se cuentan
  // una vez; todo se reparte entre los días del mes. Dividir los fijos solo
  // entre los días transcurridos inflaría la meta a inicio de mes.
  if (!earlyMonth && totalExpenses > 0 && totalSales > 0 && (evalProfit < 0 || evalMargin < 10)) {
    const monthExpenses = fixed + (totalExpenses - fixed) * (totalDays / elapsed);
    const needed = round100(monthExpenses / totalDays);
    const current = round100(totalSales / elapsed);
    out.push({
      id: "break-even",
      tone: "info",
      title: `Necesitas vender ${colones(needed)} al día`,
      text: `Es el promedio diario para cubrir los gastos del mes; hoy vendes en promedio ${colones(
        current,
      )} al día. Úsalo como meta mínima de venta.`,
    });
  }

  // 8. Reserva para emergencias (si hay utilidad)
  if (!earlyMonth && evalProfit > 0) {
    const reserve = round100(evalProfit * 0.1);
    out.push({
      id: "reserve",
      tone: "good",
      title: "Aparta una reserva para emergencias",
      text: `Si guardas el 10% de la utilidad (${colones(reserve)}) cada mes, en un año tendrías unos ${colones(
        reserve * 12,
      )} para imprevistos.`,
    });
  }

  return out
    .map((insight, i) => ({ insight, i }))
    .sort((a, b) => TONE_ORDER[a.insight.tone] - TONE_ORDER[b.insight.tone] || a.i - b.i)
    .slice(0, MAX_INSIGHTS)
    .map(({ insight }) => insight);
}
