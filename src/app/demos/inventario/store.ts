import type { InvoiceData } from "@/lib/facturas/schema";
import type { Product } from "./inventory";
import { today } from "../caja/storage";
import { EXAMPLE_INVOICE } from "./ejemplo";
import { productKey } from "./inventory";

// Lo que queda en la soda de ejemplo, en el orden de la factura de ejemplo.
const EXAMPLE_STOCK = [2.25, 2.4, 1, 3.5, 2.2, 3, 5];
const exampleProducts = (): Product[] =>
  EXAMPLE_INVOICE.lineas.map((l, i) => ({
    key: productKey(l.descripcion, l.unidad),
    nombre: l.descripcion,
    unidad: l.unidad ?? "unid",
    existencias: EXAMPLE_STOCK[i],
    ultimoCosto: l.precio_unitario,
    proveedor: EXAMPLE_INVOICE.proveedor,
    actualizado: today(),
  }));

// Almacenamiento de la demo en el navegador:
// - Facturas (con el archivo original) en IndexedDB, que admite archivos grandes.
// - Productos del inventario en localStorage.
// En la versión para clientes esto vive en la nube (base de datos y almacenamiento
// de archivos), con respaldo y acceso desde varios dispositivos.

export type InvoiceOrigin = "ia" | "ejemplo" | "manual";

export type SavedInvoice = {
  id: string;
  createdAt: string; // ISO
  fileName: string;
  mime: string;
  file: Blob; // la imagen o el PDF original, tal como se subió
  data: InvoiceData;
  origen: InvoiceOrigin;
  enCaja: boolean;
};

const DB_NAME = "deep-demo";
const STORE = "facturas";
const PRODUCTS_KEY = "deep-inventario-demo";

// Si IndexedDB no está disponible (algunos modos privados), la demo sigue en memoria.
const memory = new Map<string, SavedInvoice>();

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function run<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listInvoices(): Promise<SavedInvoice[]> {
  const db = await openDb();
  const all = db ? await run<SavedInvoice[]>(db, "readonly", (s) => s.getAll()) : [...memory.values()];
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveInvoice(invoice: SavedInvoice): Promise<void> {
  const db = await openDb();
  if (db) await run(db, "readwrite", (s) => s.put(invoice));
  else memory.set(invoice.id, invoice);
}

export async function clearInvoices(): Promise<void> {
  const db = await openDb();
  if (db) await run(db, "readwrite", (s) => s.clear());
  memory.clear();
}

// La primera vez se carga un inventario de ejemplo; al borrar la demo queda vacío.
export function loadProducts(): Product[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : exampleProducts();
  } catch {
    return exampleProducts();
  }
}

export function saveProducts(products: Product[]) {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  } catch {
    /* sin almacenamiento: el inventario vive en memoria mientras la página esté abierta */
  }
}

export const clearProducts = () => saveProducts([]);

// Prepara el archivo para enviarlo a transcribir: las fotos grandes se reducen
// a 2000 px y JPEG para viajar rápido y costar menos. El original no se toca.
const MAX_SIDE = 2000;
const DIRECT_OK = ["image/jpeg", "image/png", "image/webp"];

export async function prepareForUpload(file: Blob): Promise<Blob> {
  if (file.type === "application/pdf") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("formato");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024 && DIRECT_OK.includes(file.type)) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("formato"))), "image/jpeg", 0.85),
  );
}
