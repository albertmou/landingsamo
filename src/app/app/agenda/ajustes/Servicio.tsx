"use client";

import { useState } from "react";
import { colones } from "@/lib/motores/fechas";
import { duracion } from "@/lib/negocio/agenda";
import { alternarServicio } from "../../agenda-acciones";
import ServicioForm from "./ServicioForm";

export default function Servicio({ s, esDueno }: { s: { id: string; nombre: string; minutos: number; precio: number; activo: boolean }; esDueno: boolean }) {
  const [editando, setEditando] = useState(false);
  return (
    <li className="app-articulo" data-inactivo={!s.activo || undefined}>
      <div className="app-articulo-fila">
        <span>
          <strong>{s.nombre}</strong>{!s.activo && <span className="app-etiqueta">Oculto</span>}
          <span className="app-dato">{duracion(s.minutos)}</span>
        </span>
        <span className="app-monto">{colones(s.precio)}</span>
      </div>
      {esDueno && (
        <div className="botones">
          <button type="button" className="btn btn-sm" aria-expanded={editando} onClick={() => setEditando(!editando)}>{editando ? "Cerrar" : "Editar"}</button>
          <form action={alternarServicio}>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="activo" value={s.activo ? "no" : "si"} />
            <button type="submit" className="btn btn-sm">{s.activo ? "Dejar de ofrecerlo" : "Volver a ofrecerlo"}</button>
          </form>
        </div>
      )}
      {editando && <ServicioForm inicial={s} alGuardar={() => setEditando(false)} />}
    </li>
  );
}
