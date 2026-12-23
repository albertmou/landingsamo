// Clientes y fidelización: historial, segmentos, sellos y cupones.
import { diasEntre, sumarDias } from "./fechas.ts";

export type Visita = {
  ref: string; // pedido, cita o venta que la originó: permite deshacerla
  fecha: string;
  monto: number;
  detalle: string;
};

export type Cupon = {
  codigo: string;
  motivo: string;
  descuento: number; // porcentaje
  vence: string;
  usado?: string;
};

export type Cliente = {
  id: string;
  nombre: string;
  telefono: string; // 8 dígitos
  cumple?: string; // MM-DD
  acepta: boolean; // dio permiso para recibir promociones
  visitas: Visita[];
  sellosUsados: number;
  cupones: Cupon[];
  resenaPedida?: string;
};

export type Segmento = "nuevo" | "frecuente" | "alejandose" | "dormido";

export const SELLOS_META = 8;
export const DIAS_DORMIDO = 30;

/** Deja 8 dígitos (acepta guiones, espacios y el 506). Null si no es un número de Costa Rica. */
export function normalizarTelefono(texto: string) {
  const n = texto.replace(/\D/g, "").replace(/^(00)?506(?=\d{8}$)/, "");
  return n.length === 8 ? n : null;
}
export const verTelefono = (t: string) => `${t.slice(0, 4)}-${t.slice(4)}`;

/** Suma una visita al cliente con ese teléfono; si no existe, lo crea. */
export function registrarVisita(
  clientes: Cliente[],
  datos: { nombre: string; telefono: string; acepta?: boolean },
  visita: Visita,
): Cliente[] {
  const telefono = normalizarTelefono(datos.telefono);
  if (!telefono) throw new Error("El teléfono debe tener 8 dígitos.");
  const actual = clientes.find((c) => c.telefono === telefono);
  if (!actual) {
    const nuevo: Cliente = {
      id: `c-${telefono}`,
      nombre: datos.nombre.trim() || "Sin nombre",
      telefono,
      acepta: datos.acepta ?? false,
      visitas: [visita],
      sellosUsados: 0,
      cupones: [],
    };
    return [nuevo, ...clientes];
  }
  if (actual.visitas.some((v) => v.ref === visita.ref)) return clientes; // ya estaba
  return clientes.map((c) =>
    c === actual ? { ...c, acepta: datos.acepta ?? c.acepta, visitas: [...c.visitas, visita] } : c,
  );
}

export function quitarVisita(clientes: Cliente[], ref: string): Cliente[] {
  return clientes.map((c) =>
    c.visitas.some((v) => v.ref === ref) ? { ...c, visitas: c.visitas.filter((v) => v.ref !== ref) } : c,
  );
}

export type Ficha = {
  segmento: Segmento;
  visitas: number;
  gastado: number;
  ultima: string | null;
  diasSinVenir: number | null;
  cadaCuanto: number | null; // promedio de días entre visitas
  sellos: number;
  premio: boolean;
};

export function ficha(c: Cliente, hoy: string): Ficha {
  const fechas = c.visitas.map((v) => v.fecha).sort();
  const ultima = fechas.at(-1) ?? null;
  const dias = ultima ? diasEntre(ultima, hoy) : null;
  const cada = fechas.length > 1 ? diasEntre(fechas[0], fechas[fechas.length - 1]) / (fechas.length - 1) : null;
  let segmento: Segmento = "nuevo";
  if (dias != null && dias > DIAS_DORMIDO) segmento = "dormido";
  else if (fechas.length >= 3)
    // Se aleja si ya pasó el doble de su ritmo normal (mínimo una semana).
    segmento = dias != null && cada != null && dias > Math.max(7, cada * 2) ? "alejandose" : "frecuente";
  const sellos = Math.max(0, c.visitas.length - c.sellosUsados);
  return {
    segmento,
    visitas: fechas.length,
    gastado: c.visitas.reduce((s, v) => s + v.monto, 0),
    ultima,
    diasSinVenir: dias,
    cadaCuanto: cada,
    sellos,
    premio: sellos >= SELLOS_META,
  };
}

export function canjearPremio(c: Cliente): Cliente {
  if (c.visitas.length - c.sellosUsados < SELLOS_META) throw new Error("Todavía le faltan sellos.");
  return { ...c, sellosUsados: c.sellosUsados + SELLOS_META };
}

export const cuponVigente = (c: Cliente, motivo: string, hoy: string) =>
  c.cupones.find((k) => k.motivo === motivo && !k.usado && k.vence >= hoy);

/** Da un cupón. Si ya tiene uno vigente por el mismo motivo, no lo duplica. */
export function darCupon(
  c: Cliente,
  { motivo, descuento, dias }: { motivo: string; descuento: number; dias: number },
  hoy: string,
): { cliente: Cliente; cupon: Cupon } {
  const previo = cuponVigente(c, motivo, hoy);
  if (previo) return { cliente: c, cupon: previo };
  if (!(descuento > 0 && descuento <= 100)) throw new Error("El descuento debe estar entre 1 y 100.");
  const cupon: Cupon = {
    codigo: `${(motivo.normalize("NFD").replace(/[^a-z0-9]/gi, "").slice(0, 3) || "CUP").toUpperCase()}${c.telefono.slice(-3)}${c.cupones.length + 1}`,
    motivo,
    descuento,
    vence: sumarDias(hoy, dias),
  };
  return { cliente: { ...c, cupones: [...c.cupones, cupon] }, cupon };
}

export function usarCupon(c: Cliente, codigo: string, hoy: string): Cliente {
  const k = c.cupones.find((x) => x.codigo === codigo.trim().toUpperCase());
  if (!k) throw new Error("Ese cupón no existe.");
  if (k.usado) throw new Error("Ese cupón ya se usó.");
  if (k.vence < hoy) throw new Error("Ese cupón ya venció.");
  return { ...c, cupones: c.cupones.map((x) => (x === k ? { ...x, usado: hoy } : x)) };
}

/** Quiénes cumplen años de hoy a `dias` días, aunque se cruce el fin de año. */
export function cumpleaneros(clientes: Cliente[], hoy: string, dias = 7) {
  const fechas = Array.from({ length: dias + 1 }, (_, i) => sumarDias(hoy, i));
  return clientes
    .flatMap((cliente) => {
      const fecha = fechas.find((f) => f.slice(5) === cliente.cumple);
      return fecha ? [{ cliente, fecha }] : [];
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
