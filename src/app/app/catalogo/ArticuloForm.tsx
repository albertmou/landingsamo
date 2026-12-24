"use client";

import { useActionState, useState } from "react";
import { enviarSinReiniciar } from "@/app/components/app/enviar";
import { Plus, Trash2 } from "lucide-react";
import { guardarArticulo, type EstadoArticulo } from "../catalogo-acciones";

type Producto = { clave: string; nombre: string; unidad: string };
type Inicial = { id: string; nombre: string; precio: number; categoria: string | null; descripcion: string | null; receta: { producto: string; cantidad: number }[] };

// Crear o editar un artículo. La receta dice qué se descuenta del inventario cada vez que se vende.
export default function ArticuloForm({ productos, inicial, alGuardar }: { productos: Producto[]; inicial?: Inicial; alGuardar?: () => void }) {
  const [filas, setFilas] = useState(inicial?.receta.length ? inicial.receta : []);
  const [clave, setClave] = useState(0);
  // Al guardar bien: el formulario de "nuevo" queda limpio y el de editar se cierra.
  const [estado, accion, enviando] = useActionState<EstadoArticulo, FormData>(async (previo, datos) => {
    const r = await guardarArticulo(previo, datos);
    if (r.ok) {
      if (!inicial) { setFilas([]); setClave((k) => k + 1); }
      alGuardar?.();
    }
    return r;
  }, {});
  const pre = inicial ? `e-${inicial.id.slice(0, 8)}` : "nuevo";

  const marca = (c: string) => ({
    "aria-invalid": estado.errores?.[c] ? true : undefined,
    "aria-describedby": estado.errores?.[c] ? `${pre}-${c}-falta` : undefined,
  });
  const falta = (c: string) => estado.errores?.[c] && <p className="falta" id={`${pre}-${c}-falta`}>{estado.errores[c]}</p>;

  return (
    <form onSubmit={enviarSinReiniciar(accion)} className="hoja app-formulario" noValidate key={clave}>
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <div className="par">
        <div>
          <label htmlFor={`${pre}-nombre`}>Nombre</label>
          <input id={`${pre}-nombre`} name="nombre" defaultValue={inicial?.nombre} required placeholder="Casado con pollo" {...marca("nombre")} />
          {falta("nombre")}
        </div>
        <div>
          <label htmlFor={`${pre}-precio`}>Precio (₡)</label>
          <input id={`${pre}-precio`} name="precio" inputMode="decimal" defaultValue={inicial?.precio} required placeholder="3 500" {...marca("precio")} />
          {falta("precio")}
        </div>
      </div>
      <div className="par">
        <div>
          <label htmlFor={`${pre}-categoria`}>Categoría (opcional)</label>
          <input id={`${pre}-categoria`} name="categoria" defaultValue={inicial?.categoria ?? ""} placeholder="Almuerzos" {...marca("categoria")} />
          {falta("categoria")}
        </div>
        <div>
          <label htmlFor={`${pre}-descripcion`}>Descripción (opcional)</label>
          <input id={`${pre}-descripcion`} name="descripcion" defaultValue={inicial?.descripcion ?? ""} placeholder="Arroz, frijoles, ensalada y maduro" {...marca("descripcion")} />
          {falta("descripcion")}
        </div>
      </div>

      <fieldset className="app-receta">
        <legend>Qué usa del inventario (opcional)</legend>
        {productos.length === 0 ? (
          <p className="app-dato">Cuando tengas productos en el inventario, podés indicar qué gasta cada venta.</p>
        ) : (
          <>
            {filas.map((f, i) => (
              <div key={i} className="app-receta-fila">
                <label className="sr-only" htmlFor={`${pre}-prod-${i}`}>Producto {i + 1}</label>
                <select id={`${pre}-prod-${i}`} name="producto" defaultValue={f.producto}>
                  <option value="">Elegí un producto</option>
                  {productos.map((p) => <option key={p.clave} value={p.clave}>{p.nombre} ({p.unidad})</option>)}
                </select>
                <label className="sr-only" htmlFor={`${pre}-cant-${i}`}>Cantidad por venta</label>
                <input id={`${pre}-cant-${i}`} name="cantidad" inputMode="decimal" defaultValue={f.cantidad || ""} placeholder="Cantidad" />
                <button type="button" className="btn btn-sm" aria-label={`Quitar fila ${i + 1}`} onClick={() => setFilas(filas.filter((_, j) => j !== i))}>
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-sm" onClick={() => setFilas([...filas, { producto: "", cantidad: 0 }])}>
              <Plus aria-hidden="true" /> Agregar producto que usa
            </button>
          </>
        )}
      </fieldset>

      {estado.error && <p className="falta" role="alert">{estado.error}</p>}
      <p role="status" className="sr-only">{estado.ok ? "Guardado." : ""}</p>
      <button type="submit" className="btn btn-primary" disabled={enviando}>
        {enviando ? "Guardando…" : inicial ? "Guardar cambios" : "Agregar al catálogo"}
      </button>
    </form>
  );
}
