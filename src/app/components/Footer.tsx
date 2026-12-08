export default function Footer() {
  return (
    <footer
      id="contacto"
      className="w-full mt-24 border-t border-[var(--line)] text-[var(--paper)] py-16"
    >
      <div className="mx-auto max-w-6xl px-6 grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="section-title">¡Hablemos!</h2>
          <p className="text-[var(--paper-dim)] max-w-md">
            Cuéntanos tu idea y empecemos a construir juntos la identidad digital de tu negocio.
          </p>
        </div>

        <form action="https://formspree.io/f/xkndqpjd" method="post">
          <div className="flex flex-col gap-4">
            <label htmlFor="contacto-email" className="sr-only">
              Tu correo
            </label>
            <input
              id="contacto-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="tu@correo.com"
              className="field p-4"
            />
            <label htmlFor="contacto-mensaje" className="sr-only">
              Tu mensaje
            </label>
            <textarea
              id="contacto-mensaje"
              name="message"
              required
              rows={4}
              className="field p-4"
              placeholder="¿En qué podemos ayudarte?"
            />
            <button
              className="btn btn-primary py-4 text-sm"
              type="submit"
            >
              Enviar mensaje
            </button>
          </div>
        </form>
      </div>

      <div className="mx-auto max-w-6xl px-6 mt-12">
        <div className="pt-8 border-t border-[var(--line)] flex flex-col md:flex-row justify-between items-center gap-4">
          <span className="text-[13px] text-[var(--paper-dim)]">
            Deep · {new Date().getFullYear()}
          </span>
        </div>
      </div>
    </footer>
  );
}
