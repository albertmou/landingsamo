"use client";

import { useEffect, useRef } from "react";

// Fondo con profundidad: la retícula de circuito y la capa de nodos se
// mueven a velocidades distintas al hacer scroll (paralaje), y el único
// elemento con color (el acento de marca) deriva solo, lento y sin
// scroll — es lo único "vivo" del fondo, el resto sigue quieto salvo
// por el desplazamiento del propio scroll.
export function BackgroundScene() {
  const gridRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ticking = false;
    function update() {
      const y = window.scrollY;
      if (gridRef.current) gridRef.current.style.transform = `translateY(${y * 0.05}px)`;
      if (nodesRef.current) nodesRef.current.style.transform = `translateY(${y * 0.12}px)`;
      ticking = false;
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="bg-scene" aria-hidden="true">
      <div ref={gridRef} className="bg-layer bg-grid" />
      <div ref={nodesRef} className="bg-layer bg-nodes" />
      <div className="bg-layer bg-glow" />
    </div>
  );
}
