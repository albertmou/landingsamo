"use client";

import { useEffect } from "react";

// Mueve al bajar los elementos marcados con data-sube (píxeles por píxel de
// scroll) o data-gira (grados por píxel). Se apaga con "menos movimiento".
export default function Parallax() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const suben = [...document.querySelectorAll<HTMLElement | SVGElement>("[data-sube]")];
    const giran = [...document.querySelectorAll<HTMLElement>("[data-gira]")];
    let raf = 0;
    const mover = () => {
      raf = 0;
      const y = window.scrollY;
      if (y < window.innerHeight * 1.3)
        for (const e of suben) e.style.transform = `translateY(${y * Number(e.dataset.sube)}px)`;
      for (const e of giran) e.style.transform = `rotate(${y * Number(e.dataset.gira)}deg)`;
    };
    const alBajar = () => {
      raf ||= requestAnimationFrame(mover);
    };
    mover();
    window.addEventListener("scroll", alBajar, { passive: true });
    return () => {
      window.removeEventListener("scroll", alBajar);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
