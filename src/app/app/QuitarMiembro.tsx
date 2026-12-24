"use client";

import { quitarMiembro } from "./acciones";

// Quitar a alguien no se puede deshacer desde la app: se pide confirmación.
export default function QuitarMiembro({ usuario, nombre }: { usuario: string; nombre: string }) {
  return (
    <form
      action={quitarMiembro}
      onSubmit={(e) => {
        if (!window.confirm(`¿Quitar a ${nombre} del negocio? Para volver a entrar necesitará otra invitación.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="usuario" value={usuario} />
      <button type="submit" className="btn btn-sm app-quitar" aria-label={`Quitar a ${nombre}`}>
        Quitar
      </button>
    </form>
  );
}
