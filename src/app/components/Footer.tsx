export default function Footer() {
  return (
    <footer
      id="contacto"
      className="w-full mt-20 border-t border-[var(--border)] bg-[var(--surface)] text-white py-16 px-6"
    >
      <div className="mx-auto max-w-6xl grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="section-title">¡Hablemos!</h2>
          <p className="text-gray-400 max-w-md">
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
              className="bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] outline-none p-4 rounded-lg text-white"
            />
            <label htmlFor="contacto-mensaje" className="sr-only">
              Tu mensaje
            </label>
            <textarea
              id="contacto-mensaje"
              name="message"
              required
              rows={4}
              className="bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] outline-none p-4 rounded-lg text-white"
              placeholder="¿En qué podemos ayudarte?"
            />
            <button
              className="p-4 bg-[var(--accent)] text-white font-semibold rounded-lg hover:brightness-110 transition-all"
              type="submit"
            >
              Enviar mensaje
            </button>
          </div>
        </form>
      </div>

      <div className="mx-auto max-w-6xl mt-12 pt-8 border-t border-[var(--border)] flex flex-col md:flex-row justify-between items-center gap-4">
        <span className="text-sm text-gray-400 font-mono">
          © {new Date().getFullYear()} tkyo
        </span>
      </div>
    </footer>
  );
}
