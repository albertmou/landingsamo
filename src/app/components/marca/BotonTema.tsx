"use client";

import { Moon, Sun } from "lucide-react";

// El tema vive en <html data-tema>. Lo pone el script de layout.tsx antes de
// pintar; aquí solo se cambia y se recuerda. El CSS decide qué ícono se ve.
function cambiar() {
  const raiz = document.documentElement;
  const nuevo = raiz.dataset.tema === "oscuro" ? "claro" : "oscuro";
  raiz.dataset.tema = nuevo;
  try {
    localStorage.setItem("deep-tema", nuevo);
  } catch {
    // Sin almacenamiento (modo privado) el cambio dura lo que dure la visita.
  }
}

export default function BotonTema({ conTexto = false }: { conTexto?: boolean }) {
  return (
    <button type="button" className={`tema ${conTexto ? "con-texto" : ""}`} aria-label="Cambiar entre modo claro y oscuro" onClick={cambiar}>
      <Moon className="si-claro" aria-hidden="true" />
      <Sun className="si-oscuro" aria-hidden="true" />
      {conTexto && (
        <>
          <span className="si-claro">Modo oscuro</span>
          <span className="si-oscuro">Modo claro</span>
        </>
      )}
    </button>
  );
}
