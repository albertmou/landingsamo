// Dos negocios ficticios con datos relativos a hoy. Los teléfonos empiezan con
// 0000 a propósito: no existen, así nadie recibe mensajes de la demo.
import { productKey } from "@/app/demos/inventario/inventory";
import { espaciosLibres, reservar, type Horario, type Servicio } from "./citas";
import type { Cliente } from "./clientes";
import { sumarDias, type Momento } from "./fechas";
import { atenderCita, type Negocio } from "./negocio";

// nombre, permiso, días desde cada visita, cumple en N días
type Persona = [string, boolean, number[], number?];

function gente(lista: Persona[], hoy: string, montos: number[], detalles: string[]): Cliente[] {
  return lista.map(([nombre, acepta, dias, cumple], i) => ({
    id: `c-000000${String(i + 10)}`,
    nombre,
    telefono: `000000${i + 10}`,
    acepta,
    cumple: cumple != null ? sumarDias(hoy, cumple).slice(5) : undefined,
    sellosUsados: 0,
    cupones: [],
    visitas: dias.map((d, k) => ({
      ref: `ejemplo-${i}-${k}`,
      fecha: sumarDias(hoy, -d),
      monto: montos[(i + k) % montos.length],
      detalle: detalles[(i + k) % detalles.length],
    })),
  }));
}

const vacio = { minimos: {}, recetas: {}, pedidos: [], citas: [], servicios: [], horario: {}, campanas: [], sucesos: [], productos: [], caja: [] };

const PAN = productKey("Pan hamburguesa x 8", "paquete");
const CARNE = productKey("Carne molida especial", "kg");
const QUESO = productKey("Queso amarillo rebanado 1 kg", "paquete");
const TOMATE = productKey("Tomate", "kg");
const PAPA = productKey("Papa prefrita 2,5 kg", "bolsa");
const ACEITE = productKey("Aceite vegetal 3 L", "unid");
const LECHUGA = productKey("Lechuga americana", "unid");

const hamburguesa = (carne: number) => [
  { producto: PAN, cantidad: 0.125 },
  ...(carne ? [{ producto: CARNE, cantidad: carne }] : []),
  { producto: TOMATE, cantidad: 0.05 },
  { producto: LECHUGA, cantidad: 0.1 },
];

export function sodaEjemplo({ fecha: hoy }: Momento): Negocio {
  return {
    ...vacio,
    nombre: "Soda Ejemplo",
    minimos: { [PAN]: 2, [CARNE]: 2, [QUESO]: 1, [TOMATE]: 2, [PAPA]: 1, [ACEITE]: 1, [LECHUGA]: 3 },
    // Cantidades aproximadas por plato (paquetes, kilos, bolsas).
    recetas: {
      "combo-1": [...hamburguesa(0.12), { producto: PAPA, cantidad: 0.08 }],
      "art-sencilla": [...hamburguesa(0.18), { producto: QUESO, cantidad: 0.02 }],
      "art-doble": [...hamburguesa(0.36), { producto: QUESO, cantidad: 0.04 }],
      "pollo-sencilla": hamburguesa(0),
      "pollo-especial": [...hamburguesa(0), { producto: QUESO, cantidad: 0.02 }],
      "pollo-doble": [...hamburguesa(0), { producto: QUESO, cantidad: 0.04 }],
      alitas: [{ producto: PAPA, cantidad: 0.1 }],
    },
    clientes: gente(
      [
        ["Marta Solís", true, [2, 6, 9, 13, 17, 20, 24, 28, 33]],
        ["Luis Campos", true, [1, 8, 15, 22, 29]],
        ["Daniela Vargas", true, [38, 45, 51, 58]],
        ["Jorge Quesada", true, [4], 3],
        ["Kattia Mora", true, [16, 20, 23, 27]],
        ["Esteban Rojas", false, [41, 60]],
        ["Priscila Núñez", true, [1, 12]],
      ],
      hoy,
      [4300, 8000, 2500, 6300],
      ["Artesanal sencilla", "Dos combos", "Filet de pollo", "Alitas y fresco"],
    ),
    publicaciones: [
      { id: "ej-1", fecha: hoy, red: "Instagram", texto: "Hoy hay ceviche mixto fresco. Pedilo por WhatsApp.", hecha: false },
      { id: "ej-2", fecha: sumarDias(hoy, 2), red: "Facebook", texto: "Combo 1 a ₡2 300: hamburguesa, papas y un taco.", hecha: false },
    ],
  };
}

const servicios: Servicio[] = [
  { id: "corte", nombre: "Corte", minutos: 30, precio: 5000 },
  { id: "corte-barba", nombre: "Corte y barba", minutos: 60, precio: 8000 },
  { id: "tinte", nombre: "Tinte", minutos: 120, precio: 22000 },
  { id: "unas", nombre: "Uñas en gel", minutos: 90, precio: 12000 },
];
const jornada: [string, string][] = [["09:00", "12:00"], ["13:00", "18:00"]];
const horario: Horario = { 0: [["10:00", "14:00"]], 1: jornada, 2: jornada, 3: jornada, 4: jornada, 5: jornada, 6: jornada };

export function salonEjemplo(ahora: Momento): Negocio {
  const hoy = ahora.fecha;
  let n: Negocio = {
    ...vacio,
    nombre: "Salón Ejemplo",
    servicios,
    horario,
    clientes: gente(
      [
        ["Andrea Chaves", true, [12, 26, 40, 54, 68, 82, 96, 110]],
        ["Mario Segura", true, [21, 42, 63]],
        ["Fiorella Arias", true, [47, 70, 95]],
        ["Pablo Jiménez", true, [30, 38, 45, 52]],
        ["Silvia Monge", true, [3], 1],
        ["Rebeca Salas", false, [55]],
      ],
      hoy,
      [5000, 8000, 22000, 12000],
      ["Corte", "Corte y barba", "Tinte", "Uñas en gel"],
    ),
    publicaciones: [{ id: "ej-1", fecha: sumarDias(hoy, 1), red: "Instagram", texto: "Quedan espacios para el sábado. Reservá en línea.", hecha: false }],
  };
  // Las citas se agendan y atienden con los mismos motores que usa la demo.
  const madrugada: Momento = { fecha: hoy, hora: "00:00" };
  const agenda: [number, string, number, number][] = [
    [0, "10:00", 0, 1], [0, "11:00", 1, 0], [0, "13:00", 2, 3], [1, "10:30", 3, 1], [1, "13:00", 4, 0], [3, "11:00", 5, 0],
  ];
  agenda.forEach(([dia, hora, quien, cual], i) => {
    const fecha = sumarDias(hoy, dia);
    const servicio = servicios[cual];
    if (!espaciosLibres(n.citas, horario, servicio.minutos, fecha, madrugada).includes(hora)) return;
    const { nombre, telefono } = n.clientes[quien];
    const id = `ej-${i}`;
    n = { ...n, citas: reservar(n.citas, horario, servicio, { id, nombre, telefono, fecha, hora }, madrugada) };
    if (dia === 0 && hora < ahora.hora) n = atenderCita(n, id, { fecha, hora });
  });
  return n;
}
