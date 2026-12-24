"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Mientras la pantalla de pedidos está abierta, revisa si entraron pedidos nuevos.
export default function Refrescar({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), segundos * 1000);
    return () => clearInterval(t);
  }, [router, segundos]);
  return null;
}
