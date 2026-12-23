import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ACCEPTED_TYPES, InvoiceSchema, MAX_UPLOAD_BYTES, type AcceptedType } from "@/lib/facturas/schema";

// Transcribe la foto o el PDF de una factura a datos estructurados con Claude.
// La imagen original no se guarda aquí: la guarda el navegador. Este endpoint
// solo lee el archivo, lo transcribe y lo olvida.

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-opus-5-6";

const SYSTEM = `Transcribes facturas de compra de negocios pequeños de Costa Rica (sodas, pulperías, salones, ferreterías) para cargarlas a su inventario.

Reglas:
- Copia solo lo que se ve en el documento. Si un dato no aparece o no se lee, usa null. Nunca inventes productos, cantidades ni precios.
- Una línea por producto. Omite líneas de subtotal, impuesto o total dentro de la lista de productos.
- Números sin símbolos ni separadores de miles: "₡12.500,00" es 12500 y "$1,250.50" es 1250.5. En Costa Rica es común usar punto para miles y coma para decimales; deduce el formato por el contexto de toda la factura.
- La descripción va en el texto del producto, sin el código interno ni el código CABYS. Corrige mayúsculas sostenidas a una forma legible ("PAN HAMBURGUESA X 8" pasa a "Pan hamburguesa x 8").
- Fecha en formato YYYY-MM-DD. Las fechas costarricenses vienen como día/mes/año.
- Si la imagen está borrosa, cortada o algún valor es dudoso, dilo en "observaciones" para que la persona lo revise.
- Si no es una factura, tiquete o comprobante de compra, marca es_factura en false y deja el resto vacío o en null.`;

// Límite simple por IP. Vive en la memoria de cada instancia, así que es
// orientativo: un límite real necesita un almacén compartido (KV o base de datos).
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 15;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return json(503, {
      error: "no_configurado",
      message: "La transcripción automática no está configurada en este sitio.",
    });
  }

  // Solo aceptar llamadas desde el propio sitio.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return json(403, { error: "origen", message: "Origen no permitido." });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconocida";
  if (rateLimited(ip)) {
    return json(429, {
      error: "limite",
      message: "Llegaste al límite de facturas por hora en la demo. Intenta más tarde.",
    });
  }

  let file: File;
  try {
    const form = await req.formData();
    const value = form.get("factura");
    if (!(value instanceof File)) throw new Error("sin archivo");
    file = value;
  } catch {
    return json(400, { error: "archivo", message: "No recibimos ningún archivo." });
  }

  if (!ACCEPTED_TYPES.includes(file.type as AcceptedType)) {
    return json(415, { error: "tipo", message: "Sube una foto (JPG, PNG, WEBP) o un PDF." });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return json(413, { error: "tamano", message: "El archivo pesa más de 4 MB." });
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const source =
    file.type === "application/pdf"
      ? ({ type: "document", source: { type: "base64", media_type: "application/pdf", data } } as const)
      : ({
          type: "image",
          source: { type: "base64", media_type: file.type as Exclude<AcceptedType, "application/pdf">, data },
        } as const);

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "medium", format: betaZodOutputFormat(InvoiceSchema) },
      messages: [
        {
          role: "user",
          content: [source, { type: "text", text: "Transcribe esta factura." }],
        },
      ],
    });

    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      console.error("transcribir: respuesta sin datos", response.stop_reason);
      return json(422, {
        error: "sin_datos",
        message: "No pudimos leer la factura. Prueba con una foto más nítida o llénala a mano.",
      });
    }

    const invoice = response.parsed_output;
    if (!invoice.es_factura) {
      return json(422, {
        error: "no_es_factura",
        message: "La imagen no parece una factura. Revisa que hayas subido el archivo correcto.",
      });
    }
    return json(200, { factura: invoice });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return json(429, { error: "limite", message: "Hay mucha demanda ahora mismo. Intenta en un minuto." });
    }
    if (error instanceof Anthropic.APIError) {
      console.error("transcribir: error de la API", error.status, error.message);
    } else {
      // parse() lanza un error si el JSON llega cortado o inválido.
      console.error("transcribir: error", error);
    }
    return json(502, {
      error: "fallo",
      message: "No pudimos transcribir la factura. Intenta de nuevo o llénala a mano.",
    });
  }
}
