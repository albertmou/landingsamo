// Dónde vive el negocio de ejemplo: el navegador. Es la única pieza que cambia
// al pasar a una base de datos; los motores no saben de dónde salen los datos.
import { loadCaja, saveCaja } from "@/app/demos/caja/storage";
import { loadProducts, saveProducts } from "@/app/demos/inventario/store";
import { salonEjemplo, sodaEjemplo } from "./ejemplo";
import { momento } from "./fechas";
import type { Negocio } from "./negocio";

export type Tipo = "soda" | "salon";
const clave = (t: Tipo) => `deep-negocio-${t}-v1`;

export function cargar(tipo: Tipo): Negocio {
  const ahora = momento(new Date());
  let n = tipo === "soda" ? sodaEjemplo(ahora) : salonEjemplo(ahora);
  try {
    const raw = localStorage.getItem(clave(tipo));
    if (raw) n = { ...n, ...JSON.parse(raw) };
  } catch {
    /* datos dañados o sin almacenamiento: queda el ejemplo */
  }
  // La soda comparte la caja y el inventario con sus propias demos.
  return tipo === "soda" ? { ...n, caja: loadCaja(), productos: loadProducts() } : n;
}

export function guardar(tipo: Tipo, n: Negocio) {
  const { caja, productos, ...resto } = n;
  if (tipo === "soda") {
    saveCaja(caja);
    saveProducts(productos);
  }
  try {
    localStorage.setItem(clave(tipo), JSON.stringify(tipo === "soda" ? resto : n));
  } catch {
    /* sin almacenamiento: la demo sigue en memoria */
  }
}

/** Vuelve al ejemplo. No toca la caja ni las facturas: esas tienen su propia demo. */
export function reiniciar(tipo: Tipo): Negocio {
  try {
    localStorage.removeItem(clave(tipo));
  } catch {
    /* nada que borrar */
  }
  return cargar(tipo);
}
