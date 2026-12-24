"use client";

import { useState } from "react";
import Link from "next/link";
import { businessTypes } from "@/app/data/landing";
import Rueda from "../marca/Rueda";

type Campo = HTMLInputElement | HTMLSelectElement;

const faltas: Record<string, string> = {
  nombre: "Escribí tu nombre.",
  negocio: "Escribí el nombre del negocio.",
  tipo: "Elegí el tipo de negocio.",
  whatsapp: "Escribí un número de 8 dígitos.",
  email: "Revisá el correo: debe llevar @.",
  consentimiento: "Necesitamos tu permiso para escribirte.",
};

export default function Contact() {
  const [malos, setMalos] = useState<Record<string, boolean>>({});

  const revisar = (c: Campo) => {
    const mal = !c.validity.valid;
    setMalos((m) => ({ ...m, [c.name]: mal }));
    return mal;
  };
  // Si algo falta se explica junto al campo; si todo está bien, el formulario
  // se envía a Formspree de la forma normal.
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    const campos = [...e.currentTarget.elements].filter(
      (c): c is Campo => (c instanceof HTMLInputElement || c instanceof HTMLSelectElement) && c.name in faltas,
    );
    const conFalta = campos.filter(revisar);
    if (conFalta.length) {
      e.preventDefault();
      conFalta[0].focus();
    }
  };
  const campo = (name: string) => ({
    id: `c-${name}`,
    name,
    "aria-invalid": malos[name] || undefined,
    "aria-describedby": malos[name] ? `c-${name}-falta` : undefined,
    onBlur: (e: React.FocusEvent<Campo>) => {
      if (e.target.value) revisar(e.target);
    },
  });
  const falta = (name: string) =>
    malos[name] && (
      <p className="falta" id={`c-${name}-falta`}>
        {faltas[name]}
      </p>
    );

  return (
    <section id="contacto" className="cierre">
      <div className="fondo" data-gira="0.06">
        <Rueda nombre="Deep" />
      </div>
      <div className="ancho">
        <div>
          <h2>Empezá gratis</h2>
          <p className="lead">
            Contanos de tu negocio y te escribimos por WhatsApp en menos de 24 horas. La primera
            conversación es gratis y sin compromiso. Los primeros negocios usan Deep tres meses sin
            pagar.
          </p>
        </div>
        <form action="https://formspree.io/f/xkndqpjd" method="post" className="hoja" noValidate onSubmit={enviar}>
          <input type="hidden" name="_subject" value="Nuevo negocio interesado en Deep" />
          <div className="par">
            <div>
              <label htmlFor="c-nombre">Tu nombre</label>
              <input {...campo("nombre")} required autoComplete="name" />
              {falta("nombre")}
            </div>
            <div>
              <label htmlFor="c-negocio">Nombre del negocio</label>
              <input {...campo("negocio")} required autoComplete="organization" />
              {falta("negocio")}
            </div>
          </div>
          <div>
            <label htmlFor="c-tipo">Tipo de negocio</label>
            <select {...campo("tipo")} required defaultValue="">
              <option value="" disabled>
                Elegí una opción
              </option>
              {businessTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {falta("tipo")}
          </div>
          <div className="par">
            <div>
              <label htmlFor="c-whatsapp">WhatsApp</label>
              <input
                {...campo("whatsapp")}
                type="tel"
                inputMode="tel"
                required
                pattern="[\d\s+\-]{8,}"
                autoComplete="tel"
                placeholder="8888-8888"
              />
              {falta("whatsapp")}
            </div>
            <div>
              <label htmlFor="c-email">Correo (opcional)</label>
              <input {...campo("email")} type="email" autoComplete="email" />
              {falta("email")}
            </div>
          </div>
          <div>
            <label htmlFor="c-mensaje">¿Qué es lo que más tiempo te quita? (opcional)</label>
            <textarea id="c-mensaje" name="mensaje" rows={3} />
          </div>
          <div>
            <label className="acepto">
              <input {...campo("consentimiento")} type="checkbox" value="sí" required />
              <span>
                Acepto que Deep use estos datos para escribirme sobre el servicio, según la{" "}
                <Link href="/privacidad">política de privacidad</Link>.
              </span>
            </label>
            {falta("consentimiento")}
          </div>
          <button type="submit" className="btn btn-primary">
            Quiero probar Deep
          </button>
        </form>
      </div>
    </section>
  );
}
