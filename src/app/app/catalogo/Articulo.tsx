"use client";

import { useState } from "react";
import Confirmar from "@/app/components/app/Confirmar";
import { colones } from "@/lib/motores/fechas";
import { alternarArticulo, borrarArticulo } from "../catalogo-acciones";
import ArticuloForm from "./ArticuloForm";

type Props = {
  a: { id: string; nombre: string; precio: number; categoria: string | null; descripcion: string | null; activo: boolean; receta: { producto: string; cantidad: number }[] };
  productos: { clave: string; nombre: string; unidad: string }[];
  esDueno: boolean;
};

export default function Articulo({ a, productos, esDueno }: Props) {
  const [editando, setEditando] = useState(false);
  const usa = a.receta.map((r) => productos.find((p) => p.clave === r.producto)?.nombre).filter(Boolean);
  return (
    <li className="app-articulo" data-inactivo={!a.activo || undefined}>
      <div className="app-articulo-fila">
        <span>
          <strong>{a.nombre}</strong>
          {!a.activo && <span className="app-etiqueta">Oculto</span>}
          <span className="app-dato">
            {[a.descripcion, usa.length ? `Usa: ${usa.join(", ")}` : null].filter(Boolean).join(" · ") || "Sin descripción"}
          </span>
        </span>
        <span className="app-monto">{colones(a.precio)}</span>
      </div>
      {esDueno && (
        <div className="botones">
          <button type="button" className="btn btn-sm" aria-expanded={editando} onClick={() => setEditando(!editando)}>
            {editando ? "Cerrar" : "Editar"}
          </button>
          <form action={alternarArticulo}>
            <input type="hidden" name="id" value={a.id} />
            <input type="hidden" name="activo" value={a.activo ? "no" : "si"} />
            <button type="submit" className="btn btn-sm">{a.activo ? "Ocultar del catálogo" : "Mostrar en el catálogo"}</button>
          </form>
          <Confirmar accion={borrarArticulo} campos={{ id: a.id }} pregunta={`¿Borrar "${a.nombre}" del catálogo?`} etiqueta={`Borrar ${a.nombre}`}>
            Borrar
          </Confirmar>
        </div>
      )}
      {editando && <ArticuloForm productos={productos} inicial={a} alGuardar={() => setEditando(false)} />}
    </li>
  );
}
