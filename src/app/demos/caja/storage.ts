import type { Entry, ExpenseCategory } from "./insights";

// Datos de la demo de caja en el navegador. Lo comparten la caja y el
// inventario (una factura puede registrarse como gasto).

// v2: los gastos llevan categoría y el ejemplo cubre seis semanas.
export const STORAGE_KEY = "deep-caja-demo-v2";
// Clave anterior (sin categorías): si existe, sus registros se cargan una vez
// y los gastos sin categoría cuentan como "Otros".
const LEGACY_STORAGE_KEY = "deep-caja-demo";
// Fecha local (YYYY-MM-DD). toISOString() usa UTC y en Costa Rica (UTC-6)
// adelantaba el día a partir de las 6 p. m.
export const localDate = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const today = () => localDate(new Date());
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDate(d);
};

// Seis semanas de una soda ficticia, relativas a hoy, para que los consejos
// tengan con qué trabajar (incluida la comparación con el mes anterior).
export const sample = (): Entry[] => {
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

export function loadCaja(): Entry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(saved) ? (saved as Entry[]) : sample();
  } catch {
    return sample();
  }
}

export function saveCaja(entries: Entry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* almacenamiento no disponible: la demo sigue funcionando en memoria */
  }
}

// Agrega un movimiento al principio de la caja (si la caja no existía,
// parte del ejemplo para no dejarla vacía con un solo gasto).
export function addToCaja(entry: Entry) {
  saveCaja([entry, ...loadCaja()]);
}
