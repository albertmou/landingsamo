"use client";

// Botón de un formulario que pide confirmación antes de una acción que no se deshace.
export default function Confirmar({
  accion,
  campos,
  pregunta,
  etiqueta,
  children,
}: {
  accion: (f: FormData) => void | Promise<void>;
  campos: Record<string, string>;
  pregunta: string;
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <form action={accion} onSubmit={(e) => !window.confirm(pregunta) && e.preventDefault()}>
      {Object.entries(campos).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className="btn btn-sm app-quitar" aria-label={etiqueta}>
        {children}
      </button>
    </form>
  );
}
