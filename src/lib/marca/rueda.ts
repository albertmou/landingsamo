// La rueda: un solo generador para SVG, 3D y logotipos. La idea viene de las
// carretas, donde el dibujo de la rueda decía de qué región venía el boyero.
// Mismo nombre = misma rueda, siempre (si se cambia el orden de los sorteos,
// cambian las ruedas de todos los negocios).

export type Punto = [number, number];
export type Figura = { pts: Punto[]; color: string; lift: number; rep: number; giro: number };
type Petalo = 'punta' | 'hoja' | 'gota';

export const C = {
  petroleo: '#0B2F3A', celeste: '#BDE6F1', carreta: '#D03A16', maiz: '#FFC83D',
  montana: '#1F7A54', azul: '#1B6F9B', nube: '#F7FBFA',
};

const TAU = Math.PI * 2;
const PALETAS: string[][] = [
    [C.carreta, C.maiz, C.nube, C.azul, C.montana],
    [C.azul, C.nube, C.carreta, C.maiz, C.montana],
    [C.montana, C.maiz, C.nube, C.carreta, C.azul],
    [C.maiz, C.carreta, C.nube, C.montana, C.azul],
    [C.petroleo, C.maiz, C.carreta, C.nube, C.azul],
    [C.azul, C.celeste, C.maiz, C.nube, C.carreta],
    [C.montana, C.nube, C.maiz, C.petroleo, C.carreta],
    [C.carreta, C.nube, C.maiz, C.petroleo, C.montana],
    [C.maiz, C.nube, C.carreta, C.azul, C.montana],
    [C.petroleo, C.celeste, C.nube, C.carreta, C.maiz],
];

function azar(texto: string) {
  let h = 2166136261;
  for (const ch of texto.trim().toLowerCase()) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 16777619); }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const elegir = <T,>(r: () => number, lista: readonly T[]): T => lista[Math.floor(r() * lista.length)];

const circulo = (radio: number, cx = 0, cy = 0, n = 72): Punto[] =>
  Array.from({ length: n }, (_, i): Punto => [cx + Math.cos((i / n) * TAU) * radio, cy + Math.sin((i / n) * TAU) * radio]);

// Pétalo o punta que crece hacia +Y entre dos radios.
export function petalo(tipo: Petalo, r0: number, r1: number, ancho: number): Punto[] {
  if (tipo === 'punta') return [[-ancho, r0], [ancho, r0], [0, r1]];
  const pts: Punto[] = [];
  const n = 14;
  const perfil = tipo === 'gota' ? (t: number) => Math.sin(Math.PI * t ** 1.7) : (t: number) => Math.sin(Math.PI * t) ** 0.85;
  for (let i = 0; i <= n; i++) pts.push([ancho * perfil(i / n), r0 + (r1 - r0) * (i / n)]);
  for (let i = n - 1; i > 0; i--) pts.push([-ancho * perfil(i / n), r0 + (r1 - r0) * (i / n)]);
  return pts;
}

/** Seis capas, de la calle hacia el centro. Cada una es un medallón completo. */
export function rueda(nombre = 'Deep'): Figura[][] {
  const r = azar(nombre);
  const sorteo = elegir(r, PALETAS.slice(1));
  const [a, b, c, d, e] = nombre === 'Deep' ? PALETAS[0] : sorteo; // la de la marca es fija
  const n = nombre === 'Deep' ? 16 : elegir(r, [8, 9, 10, 11, 12, 13, 14, 16, 18]);
  const m = elegir(r, [5, 6, 7, 8, 9, 10]);
  const t1 = elegir(r, ['punta', 'punta', 'hoja'] as const);
  const t2 = elegir(r, ['hoja', 'gota'] as const);
  const pasoN = nombre === 'Deep' ? 0.6 : 0.56 + r() * 0.12;       // qué tan largas son las puntas
  const gordo = nombre === 'Deep' ? 0.82 : 0.6 + r() * 0.34;       // qué tan llenos son los pétalos
  const puntos = nombre === 'Deep' ? 2 : elegir(r, [1, 2, 3]);
  const t3 = elegir(r, ['punta', 'gota', 'hoja'] as const);
  const w = (radio: number, k: number) => Math.sin(Math.PI / n) * radio * k;
  const wm = (radio: number, k: number) => Math.sin(Math.PI / m) * radio * k;
  const f = (pts: Punto[], color: string, lift = 0, rep = 1, giro = 0): Figura => ({ pts, color, lift, rep, giro });
  return [
    [f(circulo(1), a), f(circulo(0.026, 0, 0.935, 14), e === a ? c : (a === C.maiz ? C.petroleo : C.maiz), 1, n * puntos)],
    [f(circulo(0.875), b), f(petalo(t1, pasoN, 0.85, w(0.62, 0.96)), a, 1, n), f(petalo(t1, 0.61, 0.75, w(0.62, 0.46)), c === b ? d : c, 2, n)],
    [f(circulo(0.65), d), f(petalo(t2, 0.3, 0.63, w(0.5, gordo)), c, 1, n, 0.5), f(petalo(t2, 0.4, 0.57, w(0.5, gordo * 0.42)), a, 2, n, 0.5)],
    [f(circulo(0.43), c), f(petalo(t3, 0.24, 0.415, wm(0.3, 0.8)), e, 1, m)],
    [f(circulo(0.28), a), f(petalo('hoja', 0.09, 0.265, wm(0.18, 0.8)), b, 1, m, 0.5)],
    [f(circulo(0.125), C.petroleo), f(circulo(0.06), C.maiz, 1)],
  ];
}

const trazo = (pts: Punto[], ang: number) => {
  const s = Math.sin(ang), k = Math.cos(ang);
  return 'M' + pts.map(([x, y]) => `${((x * k - y * s) * 100).toFixed(1)} ${(-(x * s + y * k) * 100).toFixed(1)}`).join('L') + 'Z';
};
/** Contenido del SVG. El nombre solo siembra el sorteo: nunca aparece en la salida. */
export function ruedaInterior(nombre: string) {
  return rueda(nombre).map((capa) => '<g>' + capa.map(({ pts, color, rep, giro }) => {
    let p = '';
    for (let i = 0; i < rep; i++) p += trazo(pts, ((i + giro) / rep) * TAU);
    return `<path fill="${color}" d="${p}"/>`;
  }).join('') + '</g>').join('');
}

/* ---------- Logotipos ---------- */
const R = 25, G = 13;                       // radio y grosor de todas las letras
const roseta = (cx: number, cy: number, color: string, r1 = 16.5) => {
  let p = '';
  for (let i = 0; i < 8; i++) {
    p += petalo('hoja', 3.6, r1, 3.1).map(([x, y], j) => {
      const a = (i / 8) * TAU, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a);
      return `${j ? 'L' : 'M'}${(cx + X).toFixed(1)} ${(cy - Y).toFixed(1)}`;
    }).join('') + 'Z';
  }
  return `<path d="${p}" fill="${color}"/>`;
};
const linea = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${G}" stroke-linecap="round" stroke-linejoin="round"/>`;
const aro = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="currentColor" stroke-width="${G}"/>`;
const letras = {
  d: (x: number, y: number, k: string) => aro(x, y) + linea(`M${x + R} ${y - 56}V${y + R}`) + roseta(x, y, k),
  p: (x: number, y: number, k: string) => aro(x, y) + linea(`M${x - R} ${y - R}V${y + 56}`) + roseta(x, y, k),
  e: (x: number, y: number) => linea(`M${x - R} ${y}H${x + R}A${R} ${R} 0 1 0 ${x + 16} ${y + 19.2}`),
};
/** "deep" completo: cuatro ruedas en fila, dos con roseta. viewBox 0 0 279 128. */
export const palabraInterior = (acento: string) =>
  letras.d(33, 64, acento) + letras.e(104, 64) + letras.e(175, 64) + letras.p(246, 64, acento);
/** Solo la d. viewBox -6 0 78 100. */
export const simboloInterior = (acento: string) => letras.d(33, 64, acento);

/* ---------- El canto ---------- */
let audio: AudioContext | undefined;
/** Cada carreta sonaba distinto. Cada nombre también. Llamar solo desde un clic. */
export function canto(nombre: string) {
  audio ??= new AudioContext();
  void audio.resume();
  const r = azar(nombre + '♪'), escala = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  let t = audio.currentTime + 0.03;
  for (let i = 0; i < 6; i++) {
    const f = elegir(r, escala);
    for (const [k, v] of [[1, 0.16], [2.76, 0.07], [5.4, 0.03]] as const) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f * k; o.connect(g).connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9 / k + 0.15);
      o.start(t); o.stop(t + 1.2);
    }
    t += elegir(r, [0.16, 0.24, 0.32]);
  }
}
