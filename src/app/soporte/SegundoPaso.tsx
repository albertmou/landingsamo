"use client";

import { useEffect, useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

type Paso = { tipo: "cargando" } | { tipo: "inscribir"; factorId: string; qr: string; secreto: string } | { tipo: "verificar"; factorId: string } | { tipo: "error"; texto: string };

// Verificación en dos pasos con una app de autenticación (Google Authenticator, 1Password, Authy…).
export default function SegundoPaso() {
  const [paso, setPaso] = useState<Paso>({ tipo: "cargando" });
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const supabase = crearClienteNavegador();
    (async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) return setPaso({ tipo: "error", texto: error.message });
      const listo = data.totp.find((f) => f.status === "verified");
      if (listo) return setPaso({ tipo: "verificar", factorId: listo.id });
      // Factores a medio inscribir de intentos anteriores: se limpian para empezar de cero.
      for (const f of data.all.filter((x) => x.status !== "verified")) await supabase.auth.mfa.unenroll({ factorId: f.id });
      const r = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Deep soporte ${new Date().toISOString().slice(0, 10)}` });
      if (r.error) return setPaso({ tipo: "error", texto: r.error.message });
      setPaso({ tipo: "inscribir", factorId: r.data.id, qr: r.data.totp.qr_code, secreto: r.data.totp.secret });
    })();
  }, []);

  const verificar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paso.tipo !== "inscribir" && paso.tipo !== "verificar") return;
    if (!/^\d{6}$/.test(codigo)) return setError("Escribí los 6 números que muestra la app.");
    setEnviando(true);
    setError("");
    const { error } = await crearClienteNavegador().auth.mfa.challengeAndVerify({ factorId: paso.factorId, code: codigo });
    setEnviando(false);
    if (error) return setError("Ese código no es válido o ya venció. Probá con el siguiente.");
    window.location.reload();
  };

  if (paso.tipo === "cargando") return <p className="tarjeta">Preparando la verificación…</p>;
  if (paso.tipo === "error") return <p className="tarjeta falta" role="alert">{paso.texto}</p>;
  return (
    <section className="tarjeta" aria-labelledby="mfa-titulo">
      <h1 id="mfa-titulo">Verificación en dos pasos</h1>
      {paso.tipo === "inscribir" ? (
        <>
          <p className="lead">El panel de soporte ve datos de todos los negocios, así que pide un segundo paso. Escaneá este código con tu app de autenticación.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={paso.qr} alt="Código QR para la app de autenticación" width={200} height={200} className="app-qr-mfa" />
          <p className="app-dato">¿No podés escanear? Escribí esta clave en la app: <code data-secreto>{paso.secreto}</code></p>
        </>
      ) : <p className="lead">Abrí tu app de autenticación y escribí el código de Deep.</p>}
      <form onSubmit={verificar} className="hoja app-formulario" noValidate>
        <div>
          <label htmlFor="mfa-codigo">Código de 6 números</label>
          <input id="mfa-codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
            aria-invalid={error ? true : undefined} aria-describedby={error ? "mfa-falta" : undefined} />
          {error && <p className="falta" id="mfa-falta" role="alert">{error}</p>}
        </div>
        <button type="submit" className="btn btn-primary" disabled={enviando}>{enviando ? "Verificando…" : "Verificar"}</button>
      </form>
    </section>
  );
}
