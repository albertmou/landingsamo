"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, PencilLine, Upload } from "lucide-react";
import ReviewForm from "@/app/demos/inventario/ReviewForm";
import { prepareForUpload } from "@/app/demos/inventario/store";
import { ACCEPTED_TYPES, type InvoiceData } from "@/lib/facturas/schema";
import { colones } from "@/lib/motores/fechas";
import { crearClienteNavegador } from "@/lib/supabase/navegador";
import { registrarFactura } from "../negocio-acciones";

type Borrador = { archivo: Blob; nombre: string; tipo: string; url: string; datos: InvoiceData; origen: "ia" | "manual" };
type Fase = { paso: "inicio" } | { paso: "leyendo"; url: string } | { paso: "fallo"; archivo: Blob; nombre: string; tipo: string; url: string; mensaje: string };

const vacia = (hoy: string): InvoiceData => ({
  es_factura: true, proveedor: null, cedula_proveedor: null, numero: null, fecha: hoy, moneda: "CRC",
  lineas: [{ descripcion: "", cantidad: null, unidad: "unid", precio_unitario: null, total: null }],
  subtotal: null, descuento: null, impuesto: null, total: null, observaciones: null,
});
const monto = (d: InvoiceData) => d.total ?? d.subtotal ?? d.lineas.reduce((s, l) => s + (l.total ?? 0), 0);
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "application/pdf": "pdf" };

export default function SubirFactura({ negocioId, hoy }: { negocioId: string; hoy: string }) {
  const router = useRouter();
  const [fase, setFase] = useState<Fase>({ paso: "inicio" });
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [aCaja, setACaja] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const revisar = (b: Borrador) => {
    setBorrador(b);
    setACaja(b.datos.moneda !== "USD" && b.datos.moneda !== "OTRA");
    setFase({ paso: "inicio" });
  };

  const leer = async (archivo: File) => {
    setAviso("");
    setError("");
    const url = URL.createObjectURL(archivo);
    const tipo = archivo.type || "application/octet-stream";
    const falla = (mensaje: string) => setFase({ paso: "fallo", archivo, nombre: archivo.name, tipo, url, mensaje });
    setFase({ paso: "leyendo", url });
    let envio: Blob;
    try {
      envio = await prepareForUpload(archivo);
    } catch {
      return falla("No pudimos abrir ese archivo. Subí una foto en JPG o PNG, o un PDF.");
    }
    try {
      const cuerpo = new FormData();
      cuerpo.append("factura", envio, archivo.name);
      const res = await fetch("/api/facturas/transcribir", { method: "POST", body: cuerpo });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.factura) {
        return falla(res.status === 503 ? "La lectura automática todavía no está activa. Podés llenar los datos a mano." : json.message ?? "No pudimos leer la factura.");
      }
      revisar({ archivo, nombre: archivo.name, tipo, url, datos: json.factura, origen: "ia" });
    } catch {
      falla("No hay conexión. Revisá tu internet o llená los datos a mano.");
    }
  };

  const elegir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (archivo) leer(archivo);
  };

  const guardar = async () => {
    if (!borrador) return;
    setGuardando(true);
    setError("");
    const supabase = crearClienteNavegador();
    // Se guarda el original tal cual; si su formato no se acepta (p. ej. HEIC), la versión JPG.
    const original = (ACCEPTED_TYPES as readonly string[]).includes(borrador.tipo) ? borrador.archivo : await prepareForUpload(borrador.archivo).catch(() => null);
    let ruta: string | null = null;
    if (original) {
      ruta = `${negocioId}/${crypto.randomUUID()}.${EXT[original.type] ?? "jpg"}`;
      const { error: errSubida } = await supabase.storage.from("facturas").upload(ruta, original, { contentType: original.type });
      if (errSubida) {
        setGuardando(false);
        return setError("No pudimos guardar la imagen. Revisá tu conexión e intentá de nuevo.");
      }
    }
    const datos = { ...borrador.datos, lineas: borrador.datos.lineas.filter((l) => l.descripcion.trim()) };
    const r = await registrarFactura({ datos, archivo: ruta, origen: borrador.origen, enCaja: aCaja });
    if (!r.ok) {
      if (ruta) await supabase.storage.from("facturas").remove([ruta]); // no dejar archivos sueltos
      setGuardando(false);
      return setError(r.error);
    }
    URL.revokeObjectURL(borrador.url);
    setBorrador(null);
    setGuardando(false);
    setAviso(`Factura guardada: ${r.productos} producto${r.productos === 1 ? "" : "s"} sumado${r.productos === 1 ? "" : "s"} al inventario${aCaja ? " y el gasto anotado en la caja" : ""}.`);
    router.refresh();
  };

  const bloqueada = borrador && (borrador.datos.moneda === "USD" || borrador.datos.moneda === "OTRA");

  return (
    <div className="app-factura">
      <p role="status" className={aviso ? "app-aviso" : "sr-only"}>{aviso}</p>
      {!borrador && (
        <div className="botones">
          <label className={`btn btn-primary btn-sm ${fase.paso === "leyendo" ? "deshabilitado" : ""}`}>
            <Upload aria-hidden="true" /> Subir factura
            <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={elegir} disabled={fase.paso === "leyendo"} />
          </label>
          <label className={`btn btn-sm app-solo-movil ${fase.paso === "leyendo" ? "deshabilitado" : ""}`}>
            <Camera aria-hidden="true" /> Tomar foto
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={elegir} disabled={fase.paso === "leyendo"} />
          </label>
        </div>
      )}
      {fase.paso === "leyendo" && (
        <p role="status" className="app-leyendo">
          <Loader2 aria-hidden="true" className="girando" /> Leyendo la factura… suele tardar unos segundos.
        </p>
      )}
      {fase.paso === "fallo" && (
        <div role="alert" className="app-enlace">
          <p>{fase.mensaje}</p>
          <div className="botones">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => revisar({ archivo: fase.archivo, nombre: fase.nombre, tipo: fase.tipo, url: fase.url, datos: vacia(hoy), origen: "manual" })}>
              <PencilLine aria-hidden="true" /> Llenar a mano con esta imagen
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setFase({ paso: "inicio" })}>Descartar</button>
          </div>
        </div>
      )}
      {borrador && (
        <div className="app-revision">
          <div>
            {borrador.tipo === "application/pdf" ? (
              <a href={borrador.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Abrir el PDF</a>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- imagen local (blob) recién elegida
              <img src={borrador.url} alt="Factura que vas a guardar" />
            )}
          </div>
          <div>
            <ReviewForm data={borrador.datos} onChange={(datos) => setBorrador({ ...borrador, datos })} />
            <label className="app-check">
              <input type="checkbox" checked={aCaja && !bloqueada} disabled={!!bloqueada} onChange={(e) => setACaja(e.target.checked)} />
              <span>
                Anotar {colones(monto(borrador.datos))} como gasto en la caja
                <span className="app-dato">{bloqueada ? "La factura no está en colones: anotala a mano con el tipo de cambio." : "Categoría: Insumos y mercadería."}</span>
              </span>
            </label>
            {error && <p className="falta" role="alert">{error}</p>}
            <div className="botones">
              <button type="button" className="btn btn-primary" onClick={guardar} disabled={guardando}>
                {guardando ? "Guardando…" : "Guardar en el inventario"}
              </button>
              <button type="button" className="btn" onClick={() => { URL.revokeObjectURL(borrador.url); setBorrador(null); }} disabled={guardando}>
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
