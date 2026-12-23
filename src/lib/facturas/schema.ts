import * as z from "zod";

// Formato en que Deep guarda una factura. Lo usa el servidor para pedirle a
// Claude una salida estructurada y el navegador para el formulario de revisión.
// Todo lo que puede no venir en la factura admite null: así el modelo no
// tiene que inventar un valor que no ve.

export const InvoiceLineSchema = z.object({
  descripcion: z.string().describe("Producto tal como aparece en la factura, sin códigos internos"),
  cantidad: z.number().nullable().describe("Cantidad comprada; null si no se lee"),
  unidad: z
    .string()
    .nullable()
    .describe('Unidad de medida en minúscula: "unid", "kg", "g", "l", "ml", "caja", "paquete", "saco", etc.'),
  precio_unitario: z.number().nullable().describe("Precio por unidad, sin símbolo de moneda"),
  total: z.number().nullable().describe("Total de la línea (cantidad × precio, menos descuentos)"),
});

export const InvoiceSchema = z.object({
  es_factura: z
    .boolean()
    .describe("false si la imagen no es una factura, tiquete o comprobante de compra"),
  proveedor: z.string().nullable().describe("Nombre comercial o razón social de quien vende"),
  cedula_proveedor: z.string().nullable().describe("Cédula física o jurídica del proveedor, si aparece"),
  numero: z.string().nullable().describe("Número o consecutivo de la factura"),
  fecha: z.string().nullable().describe("Fecha de emisión en formato YYYY-MM-DD"),
  moneda: z.enum(["CRC", "USD", "OTRA"]).nullable().describe("CRC para colones (₡), USD para dólares"),
  lineas: z.array(InvoiceLineSchema).describe("Una entrada por producto comprado, en el orden de la factura"),
  subtotal: z.number().nullable(),
  descuento: z.number().nullable(),
  impuesto: z.number().nullable().describe("IVA u otros impuestos sumados"),
  total: z.number().nullable().describe("Total a pagar"),
  observaciones: z
    .string()
    .nullable()
    .describe("Partes ilegibles, cortadas o dudosas que la persona debe revisar; null si todo se lee bien"),
});

export type InvoiceLine = z.infer<typeof InvoiceLineSchema>;
export type InvoiceData = z.infer<typeof InvoiceSchema>;

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel limita el cuerpo a ~4,5 MB
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"] as const;
export type AcceptedType = (typeof ACCEPTED_TYPES)[number];
