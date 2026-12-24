"use client";

import { useState } from "react";
import { revisarCodigo, revisarCorreo } from "@/lib/cuentas/cuentas";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

// Se entra con un código de 6 dígitos que llega al correo: no hay contraseñas
// que olvidar y funciona igual desde el celular.
export default function FormEntrar({ destino }: { destino: string }) {
  const [paso, setPaso] = useState<"correo" | "codigo">("correo");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const pedirCodigo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const limpio = revisarCorreo(new FormData(e.currentTarget).get("correo"));
    if (!limpio) return setError("Revisá el correo: debe llevar @ y un dominio.");
    setEnviando(true);
    setError("");
    const { error } = await crearClienteNavegador().auth.signInWithOtp({ email: limpio, options: { shouldCreateUser: true } });
    setEnviando(false);
    if (error) return setError(error.status === 429 ? "Pediste muchos códigos seguidos. Esperá un minuto." : "No pudimos enviar el código. Intentá de nuevo.");
    setCorreo(limpio);
    setPaso("codigo");
  };

  const verificar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const codigo = revisarCodigo(new FormData(e.currentTarget).get("codigo"));
    if (!codigo) return setError("El código tiene 6 números.");
    setEnviando(true);
    setError("");
    const { error } = await crearClienteNavegador().auth.verifyOtp({ email: correo, token: codigo, type: "email" });
    if (error) {
      setEnviando(false);
      return setError("El código no es correcto o ya venció. Revisalo o pedí otro.");
    }
    // Carga completa: el servidor lee la cookie de sesión recién creada.
    window.location.replace(destino);
  };

  return (
    <section className="tarjeta app-entrar" aria-labelledby="entrar-titulo">
      <h1 id="entrar-titulo">Entrar a Deep</h1>
      {paso === "correo" ? (
        <form onSubmit={pedirCodigo} className="hoja app-formulario" noValidate>
          <p className="lead">Te mandamos un código a tu correo. No necesitás contraseña.</p>
          <div>
            <label htmlFor="e-correo">Tu correo</label>
            <input
              id="e-correo"
              name="correo"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "e-error" : undefined}
            />
          </div>
          {error && (
            <p className="falta" id="e-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviarme el código"}
          </button>
          <p className="chico">
            Al entrar aceptás los <a href="/terminos">términos de servicio</a> y la <a href="/privacidad">política de privacidad</a>.
          </p>
        </form>
      ) : (
        <form onSubmit={verificar} className="hoja app-formulario" noValidate>
          <p className="lead">
            Escribí el código que mandamos a <strong>{correo}</strong>. Si no lo ves, revisá la carpeta de spam.
          </p>
          <div>
            <label htmlFor="e-codigo">Código de 6 números</label>
            <input
              id="e-codigo"
              name="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              maxLength={7}
              required
              autoFocus
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "e-error" : undefined}
            />
          </div>
          {error && (
            <p className="falta" id="e-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? "Entrando…" : "Entrar"}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setPaso("correo");
              setError("");
            }}
          >
            Usar otro correo o pedir otro código
          </button>
        </form>
      )}
    </section>
  );
}
