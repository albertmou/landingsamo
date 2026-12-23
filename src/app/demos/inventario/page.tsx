"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BotonTema from "@/app/components/marca/BotonTema";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Package,
  PencilLine,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { formatColones } from "@/app/data/menu";
import type { InvoiceData } from "@/lib/facturas/schema";
import { addToCaja, today } from "../caja/storage";
import { EXAMPLE_IMAGE, EXAMPLE_INVOICE } from "./ejemplo";
import { applyInvoice, isUsableLine, type Product } from "./inventory";
import ReviewForm from "./ReviewForm";
import { cargar, guardar } from "@/lib/motores/almacen";
import { ordenesDeCompra, porAcabarse, verEstimado, type Minimos } from "@/lib/motores/compras";
import { abrirWhatsapp } from "../_partes/whatsapp";
import {
  clearInvoices,
  clearProducts,
  listInvoices,
  loadProducts,
  prepareForUpload,
  saveInvoice,
  saveProducts,
  type InvoiceOrigin,
  type SavedInvoice,
} from "./store";

type Draft = {
  file: Blob;
  fileName: string;
  mime: string;
  url: string; // vista previa del original
  data: InvoiceData;
  origen: InvoiceOrigin;
};

type Phase =
  | { kind: "idle" }
  | { kind: "reading"; url: string; mime: string }
  | { kind: "failed"; file: Blob; fileName: string; mime: string; url: string; message: string };

const emptyInvoice = (): InvoiceData => ({
  es_factura: true,
  proveedor: null,
  cedula_proveedor: null,
  numero: null,
  fecha: today(),
  moneda: "CRC",
  lineas: [{ descripcion: "", cantidad: null, unidad: "unid", precio_unitario: null, total: null }],
  subtotal: null,
  descuento: null,
  impuesto: null,
  total: null,
  observaciones: null,
});

const originLabel: Record<InvoiceOrigin, string> = {
  ia: "Transcrita automáticamente",
  ejemplo: "Factura de ejemplo",
  manual: "Llenada a mano",
};

const invoiceAmount = (d: InvoiceData) =>
  d.total ?? d.subtotal ?? d.lineas.reduce((s, l) => s + (l.total ?? 0), 0);

const formatQty = (n: number) => n.toLocaleString("es-CR", { maximumFractionDigits: 2 });

function Preview({ url, mime, className = "" }: { url: string; mime: string; className?: string }) {
  if (mime === "application/pdf") {
    return (
      <object data={url} type="application/pdf" className={`w-full h-[70vh] ${className}`}>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn">
          <FileText className="h-4 w-4" aria-hidden="true" /> Abrir el PDF
        </a>
      </object>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- imagen local (blob) del usuario
  return <img src={url} alt="Factura subida" className={`w-full h-auto rounded-xl ${className}`} />;
}

export default function InventarioDemoPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [minimos, setMinimos] = useState<Minimos>({});
  const [invoices, setInvoices] = useState<SavedInvoice[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toCaja, setToCaja] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewing, setViewing] = useState<SavedInvoice | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Datos guardados en el navegador: solo se pueden leer después de montar.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setProducts(loadProducts());
    setMinimos(cargar("soda").minimos);
    /* eslint-enable react-hooks/set-state-in-effect */
    listInvoices().then(setInvoices);
  }, []);

  // Miniaturas de las facturas guardadas (URLs temporales del navegador).
  useEffect(() => {
    const urls = Object.fromEntries(invoices.map((inv) => [inv.id, URL.createObjectURL(inv.file)]));
    /* eslint-disable react-hooks/set-state-in-effect */
    setThumbs(urls);
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
  }, [invoices]);

  useEffect(() => {
    if (viewing) dialogRef.current?.showModal();
  }, [viewing]);

  const startReview = (d: Omit<Draft, "url">, url: string) => {
    setDraft({ ...d, url });
    setToCaja(d.data.moneda !== "USD" && d.data.moneda !== "OTRA");
    setPhase({ kind: "idle" });
  };

  const discard = () => {
    if (draft) URL.revokeObjectURL(draft.url);
    if (phase.kind === "failed") URL.revokeObjectURL(phase.url);
    setDraft(null);
    setPhase({ kind: "idle" });
  };

  const transcribe = async (file: File) => {
    setNotice(null);
    discard();
    const url = URL.createObjectURL(file);
    const mime = file.type || "application/octet-stream";
    const fail = (message: string) => setPhase({ kind: "failed", file, fileName: file.name, mime, url, message });
    setPhase({ kind: "reading", url, mime });

    let upload: Blob;
    try {
      upload = await prepareForUpload(file);
    } catch {
      return fail("No pudimos abrir ese archivo. Subí una foto en JPG o PNG, o un PDF.");
    }
    if (upload.size > 4 * 1024 * 1024) return fail("El archivo pesa más de 4 MB. Probá con una foto más liviana.");

    try {
      const body = new FormData();
      body.append("factura", upload, file.name);
      const res = await fetch("/api/facturas/transcribir", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.factura) {
        return fail(
          res.status === 503
            ? "La lectura automática no está activa en este sitio todavía. Podés llenar los datos a mano o probar con la factura de ejemplo."
            : (json.message ?? "No pudimos leer la factura."),
        );
      }
      startReview({ file, fileName: file.name, mime, data: json.factura, origen: "ia" }, url);
    } catch {
      fail("No hay conexión. Revisá tu internet o llená los datos a mano.");
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (file) transcribe(file);
  };

  const useExample = async () => {
    setNotice(null);
    discard();
    const blob = await (await fetch(EXAMPLE_IMAGE)).blob();
    startReview(
      { file: blob, fileName: "factura-ejemplo.jpg", mime: "image/jpeg", data: structuredClone(EXAMPLE_INVOICE), origen: "ejemplo" },
      URL.createObjectURL(blob),
    );
  };

  const fillByHand = () => {
    if (phase.kind !== "failed") return;
    const { file, fileName, mime, url } = phase;
    startReview({ file, fileName, mime, data: emptyInvoice(), origen: "manual" }, url);
  };

  const save = async () => {
    if (!draft) return;
    const data = { ...draft.data, lineas: draft.data.lineas.filter((l) => l.descripcion.trim() !== "") };
    const usable = data.lineas.filter(isUsableLine).length;
    const next = applyInvoice(products, data, today());
    const registerInCaja = toCaja && invoiceAmount(data) > 0;
    await saveInvoice({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      fileName: draft.fileName,
      mime: draft.mime,
      file: draft.file,
      data,
      origen: draft.origen,
      enCaja: registerInCaja,
    });
    saveProducts(next);
    if (registerInCaja) {
      addToCaja({
        id: crypto.randomUUID(),
        type: "gasto",
        category: "Insumos y mercadería",
        concept: `Factura ${data.numero ? `${data.numero.slice(-6)} ` : ""}de ${data.proveedor ?? "proveedor"}`,
        amount: Math.round(invoiceAmount(data)),
        date: data.fecha ?? today(),
      });
    }
    setProducts(next);
    setInvoices(await listInvoices());
    URL.revokeObjectURL(draft.url);
    setDraft(null);
    setNotice(
      `Factura guardada. Se actualizaron ${usable} producto${usable === 1 ? "" : "s"} del inventario${
        registerInCaja ? " y se registró el gasto en la caja" : ""
      }.`,
    );
  };

  const resetDemo = async () => {
    if (!window.confirm("¿Borrar todas las facturas y el inventario de esta demo?")) return;
    discard();
    await clearInvoices();
    clearProducts();
    setProducts([]);
    setInvoices([]);
    setNotice("Se borraron los datos de la demo.");
  };

  // El mínimo vive con los datos del negocio, para que el panel también avise.
  const cambiarMinimo = (key: string, texto: string) => {
    const siguiente = { ...minimos };
    if (texto === "" || !(Number(texto) >= 0)) delete siguiente[key];
    else siguiente[key] = Number(texto);
    setMinimos(siguiente);
    guardar("soda", { ...cargar("soda"), minimos: siguiente });
  };
  const bajos = new Set(porAcabarse(products, minimos).map((p) => p.key));
  const ordenes = ordenesDeCompra(products, minimos, "Soda Ejemplo");

  const closeViewer = () => {
    dialogRef.current?.close();
    setViewing(null);
  };

  const busy = phase.kind === "reading";
  const currencyBlocked = draft && (draft.data.moneda === "USD" || draft.data.moneda === "OTRA");

  return (
    <div className="min-h-screen text-[var(--texto)]">
      <header className="sticky top-0 z-20 border-b border-[var(--linea)] bg-[var(--barra)] backdrop-blur px-6 py-4 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--texto-2)] hover:text-[var(--texto)]">
          <ArrowLeft className="h-4 w-4" /> Volver a Deep
        </Link>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Demo · inventario</span>
          <BotonTema />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10 space-y-10">
        <div>
          <h1 className="font-display !font-extrabold text-[clamp(36px,6vw,56px)] leading-[1.05] tracking-[-0.02em]">
            Inventario desde tus facturas
          </h1>
          <p className="mt-4 text-[var(--texto-2)] max-w-2xl">
            Tomá una foto de la factura del proveedor. Deep la lee, vos revisás y con un toque se suman
            los productos al inventario y el gasto a la caja. La foto original queda guardada.
          </p>
        </div>

        <p aria-live="polite" className={notice ? "card p-4 flex items-start gap-3" : "sr-only"}>
          {notice && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--bien)]" aria-hidden="true" />}
          {notice}
        </p>

        {/* Subir */}
        {!draft && (
          <section aria-labelledby="subir" className="card p-4 sm:p-6 md:p-8">
            <h2 id="subir" className="font-display text-[26px] leading-tight">
              Agregá una factura
            </h2>
            <p className="mt-2 text-[15px] text-[var(--texto-2)]">
              Foto (JPG, PNG, WEBP) o PDF de hasta 4 MB.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <label className={`btn btn-primary !py-3 !px-5 cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
                <Upload className="h-4 w-4" aria-hidden="true" /> Subir factura
                <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={onPick} disabled={busy} />
              </label>
              <label className={`btn !py-3 !px-5 cursor-pointer sm:hidden ${busy ? "pointer-events-none opacity-60" : ""}`}>
                <Camera className="h-4 w-4" aria-hidden="true" /> Tomar foto
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPick} disabled={busy} />
              </label>
              <button type="button" onClick={useExample} disabled={busy} className="btn !py-3 !px-5 disabled:opacity-60">
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Probar con una factura de ejemplo
              </button>
            </div>

            {phase.kind === "reading" && (
              <div className="mt-8 grid md:grid-cols-[220px_1fr] gap-6 items-start" aria-busy="true">
                <div className="opacity-70">
                  <Preview url={phase.url} mime={phase.mime} className="max-h-72 object-contain" />
                </div>
                <div role="status" className="space-y-3">
                  <p className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--detalle)]" aria-hidden="true" />
                    Leyendo la factura… suele tardar unos segundos.
                  </p>
                  {[70, 90, 60, 80].map((w) => (
                    <div key={w} className="h-4 rounded-xl bg-[var(--linea)] animate-pulse" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </div>
            )}

            {phase.kind === "failed" && (
              <div className="mt-8 grid md:grid-cols-[220px_1fr] gap-6 items-start">
                <Preview url={phase.url} mime={phase.mime} className="max-h-72 object-contain" />
                <div role="alert" className="space-y-4">
                  <p className="text-[15px]">{phase.message}</p>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={fillByHand} className="btn btn-primary">
                      <PencilLine className="h-4 w-4" aria-hidden="true" /> Llenar a mano con esta imagen
                    </button>
                    <button type="button" onClick={discard} className="btn">
                      Descartar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Revisar */}
        {draft && (
          <section aria-labelledby="revisar" className="card p-4 sm:p-6 md:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="revisar" className="font-display text-[26px] leading-tight">
                Revisá la factura
              </h2>
              <span className="eyebrow">{originLabel[draft.origen]}</span>
            </div>
            <p className="mt-2 text-[15px] text-[var(--texto-2)]">
              Compará con la imagen y corregí lo que haga falta. Nada se guarda hasta que confirmés.
            </p>
            <div className="mt-6 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 items-start">
              <div className="lg:sticky lg:top-24">
                <Preview url={draft.url} mime={draft.mime} className="border border-[var(--linea)]" />
                <a
                  href={draft.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[14px] text-[var(--detalle)] hover:text-[var(--texto)]"
                >
                  Ver en grande <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <div>
                <ReviewForm data={draft.data} onChange={(data) => setDraft({ ...draft, data })} />
                <div className="mt-6 border-t border-[var(--linea)] pt-6 space-y-4">
                  <label className="flex items-start gap-3 text-[15px]">
                    <input
                      type="checkbox"
                      checked={toCaja && !currencyBlocked}
                      disabled={!!currencyBlocked}
                      onChange={(e) => setToCaja(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--accion)]"
                    />
                    <span>
                      Registrar {formatColones(Math.round(invoiceAmount(draft.data)))} como gasto en la caja
                      <span className="block text-[13px] text-[var(--texto-2)]">
                        {currencyBlocked
                          ? "La factura no está en colones: registrala en la caja a mano con el tipo de cambio del día."
                          : "Categoría: Insumos y mercadería."}
                      </span>
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={save} className="btn btn-primary !py-3 !px-6">
                      Guardar en el inventario
                    </button>
                    <button type="button" onClick={discard} className="btn !py-3">
                      Descartar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Inventario */}
        <section aria-labelledby="inventario">
          <h2 id="inventario" className="font-display text-[30px] leading-tight flex items-center gap-3">
            <Package className="h-5 w-5 text-[var(--detalle)]" aria-hidden="true" /> Tu inventario
          </h2>
          {products.length === 0 ? (
            <p className="mt-4 card p-6 text-[15px] text-[var(--texto-2)]">
              Todavía no hay productos. Subí tu primera factura o probá con la de ejemplo.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--linea)]">
              <table className="w-full text-[14px]">
                <thead className="bg-[var(--superficie)] text-left text-[12px] uppercase tracking-[0.1em] text-[var(--texto-2)]">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Producto</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Existencias</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right">Avisar en</th>
                    <th scope="col" className="px-4 py-3 font-medium text-right hidden sm:table-cell">Último costo</th>
                    <th scope="col" className="px-4 py-3 font-medium hidden md:table-cell">Proveedor</th>
                    <th scope="col" className="px-4 py-3 font-medium hidden sm:table-cell">Actualizado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--linea)]">
                  {products.map((p) => (
                    <tr key={p.key}>
                      <td className="px-4 py-3">
                        {p.nombre}
                        {bajos.has(p.key) && <span className="block font-semibold text-[var(--accion-texto)]">Queda poco</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums tabular-nums whitespace-nowrap">
                        {formatQty(p.existencias)} {p.unidad}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          aria-label={`Cantidad mínima de ${p.nombre}`}
                          value={minimos[p.key] ?? ""}
                          onChange={(e) => cambiarMinimo(p.key, e.target.value)}
                          className="field w-20 p-2 text-right text-[16px] tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap hidden sm:table-cell">
                        {p.ultimoCosto != null ? formatColones(Math.round(p.ultimoCosto)) : "—"}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-[var(--texto-2)]">{p.proveedor ?? "—"}</td>
                      <td className="px-4 py-3 hidden sm:table-cell text-[var(--texto-2)]">{p.actualizado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Compras */}
        {products.length > 0 && (
          <section aria-labelledby="compras">
            <h2 id="compras" className="font-display text-[30px] leading-tight">Lo que toca comprar</h2>
            {ordenes.length === 0 ? (
              <p className="mt-4 card p-6 text-[15px] text-[var(--texto-2)]">
                Por ahora no hace falta nada. Cuando un producto llegue a su mínimo, aquí sale el pedido listo.
              </p>
            ) : (
              <ul className="mt-4 grid gap-4">
                {ordenes.map((o) => (
                  <li key={o.proveedor} className="card p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-lg">{o.proveedor}</p>
                      <p className="text-[var(--texto-2)] tabular-nums">{verEstimado(o)}</p>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-[var(--cielo)] p-4 text-[15px]">{o.mensaje}</p>
                    <button type="button" className="btn btn-sm mt-4" onClick={() => abrirWhatsapp(o.mensaje)}>
                      Enviar por WhatsApp
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Facturas guardadas */}
        <section aria-labelledby="facturas">
          <h2 id="facturas" className="font-display text-[30px] leading-tight flex items-center gap-3">
            <FileText className="h-5 w-5 text-[var(--detalle)]" aria-hidden="true" /> Facturas guardadas
          </h2>
          {invoices.length === 0 ? (
            <p className="mt-4 card p-6 text-[15px] text-[var(--texto-2)]">
              Aquí vas a ver cada factura con su imagen original y lo que se transcribió.
            </p>
          ) : (
            <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {invoices.map((inv) => (
                <li key={inv.id}>
                  <button
                    type="button"
                    onClick={() => setViewing(inv)}
                    className="card w-full text-left p-4 flex gap-4 items-start"
                  >
                    <span className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--linea)] bg-[var(--hueco)] grid place-items-center">
                      {inv.mime === "application/pdf" || !thumbs[inv.id] ? (
                        <FileText className="h-6 w-6 text-[var(--texto-2)]" aria-hidden="true" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- miniatura local (blob)
                        <img src={thumbs[inv.id]} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium truncate">{inv.data.proveedor ?? "Proveedor sin nombre"}</span>
                      <span className="block text-[13px] text-[var(--texto-2)]">
                        {inv.data.fecha ?? "Sin fecha"} · {inv.data.lineas.length} productos
                      </span>
                      <span className="block mt-1 font-semibold tabular-nums text-[14px] tabular-nums">
                        {formatColones(Math.round(invoiceAmount(inv.data)))}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--linea)] pt-6">
          <p className="text-[13px] text-[var(--texto-2)] max-w-xl">
            Demo de Deep: las facturas y el inventario se guardan solo en este navegador. La versión
            para clientes los guarda en la nube, con respaldo y acceso desde varios celulares.
          </p>
          <button type="button" onClick={resetDemo} className="btn">
            Borrar datos de la demo
          </button>
        </div>
      </main>

      <dialog
        ref={dialogRef}
        onClose={() => setViewing(null)}
        aria-labelledby="visor-titulo"
        className="m-auto w-[min(960px,calc(100vw-32px))] max-h-[calc(100vh-32px)] rounded-xl border border-[var(--linea)] bg-[var(--superficie)] p-0 text-[var(--texto)] backdrop:bg-[#0b2f3a]/70"
      >
        {viewing && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="visor-titulo" className="font-display text-[26px] leading-tight">
                  {viewing.data.proveedor ?? "Factura"}
                </h2>
                <p className="text-[13px] text-[var(--texto-2)]">
                  {viewing.data.numero ? `N.º ${viewing.data.numero} · ` : ""}
                  {viewing.data.fecha ?? "Sin fecha"} · {originLabel[viewing.origen]}
                  {viewing.enCaja ? " · registrada en la caja" : ""}
                </p>
              </div>
              <button type="button" onClick={closeViewer} aria-label="Cerrar" className="btn !p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 grid md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                {thumbs[viewing.id] && <Preview url={thumbs[viewing.id]} mime={viewing.mime} className="border border-[var(--linea)]" />}
                {thumbs[viewing.id] && (
                  <a href={thumbs[viewing.id]} download={viewing.fileName} className="btn">
                    <Download className="h-4 w-4" aria-hidden="true" /> Descargar original
                  </a>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[14px]">
                  <thead className="text-left text-[12px] uppercase tracking-[0.1em] text-[var(--texto-2)]">
                    <tr>
                      <th scope="col" className="py-2 pr-2 font-medium">Producto</th>
                      <th scope="col" className="py-2 px-2 font-medium text-right">Cant.</th>
                      <th scope="col" className="py-2 pl-2 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--linea)]">
                    {viewing.data.lineas.map((l, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-2">{l.descripcion}</td>
                        <td className="py-2 px-2 text-right font-semibold tabular-nums tabular-nums whitespace-nowrap">
                          {l.cantidad != null ? `${formatQty(l.cantidad)} ${l.unidad ?? ""}` : "—"}
                        </td>
                        <td className="py-2 pl-2 text-right font-semibold tabular-nums tabular-nums whitespace-nowrap">
                          {l.total != null ? formatColones(Math.round(l.total)) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--linea)]">
                      <th scope="row" colSpan={2} className="pt-3 text-right font-medium">
                        Total
                      </th>
                      <td className="pt-3 text-right font-semibold tabular-nums tabular-nums">
                        {formatColones(Math.round(invoiceAmount(viewing.data)))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
