import type { InvoiceData } from "@/lib/facturas/schema";

// Transcripción de public/demo/factura-ejemplo.jpg (proveedor ficticio). Se usa
// cuando el sitio no tiene la transcripción automática configurada, o cuando la
// persona quiere probar la demo sin subir una factura propia.
export const EXAMPLE_IMAGE = "/demo/factura-ejemplo.jpg";

export const EXAMPLE_INVOICE: InvoiceData = {
  es_factura: true,
  proveedor: "Distribuidora El Valle S.A.",
  cedula_proveedor: "3-101-000000",
  numero: "00100001010000012345",
  fecha: "2026-12-18",
  moneda: "CRC",
  lineas: [
    { descripcion: "Pan hamburguesa x 8", cantidad: 6, unidad: "paquete", precio_unitario: 1950, total: 11700 },
    { descripcion: "Carne molida especial", cantidad: 5, unidad: "kg", precio_unitario: 4800, total: 24000 },
    { descripcion: "Queso amarillo rebanado 1 kg", cantidad: 2, unidad: "paquete", precio_unitario: 5200, total: 10400 },
    { descripcion: "Tomate", cantidad: 4, unidad: "kg", precio_unitario: 1350, total: 5400 },
    { descripcion: "Papa prefrita 2,5 kg", cantidad: 3, unidad: "bolsa", precio_unitario: 6100, total: 18300 },
    { descripcion: "Aceite vegetal 3 L", cantidad: 2, unidad: "unid", precio_unitario: 5650, total: 11300 },
    { descripcion: "Lechuga americana", cantidad: 6, unidad: "unid", precio_unitario: 650, total: 3900 },
  ],
  subtotal: 85000,
  descuento: 0,
  impuesto: 850,
  total: 85850,
  observaciones: null,
};
