// URL pública del sitio, usada para metadatos, sitemap y robots.
// Prioridad: NEXT_PUBLIC_SITE_URL (dominio propio) > dominio de producción
// que Vercel define automáticamente > localhost en desarrollo.
export const siteUrl = (() => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
})();

export const siteName = "Deep";
export const siteDescription =
  "Recibí pedidos por WhatsApp, llevá la caja y controlá el inventario desde el celular. Hecho en Costa Rica para sodas, pulperías, salones y otros negocios de barrio.";

// Base de Open Graph. Las páginas que definen su propio openGraph deben
// partir de esta, porque Next reemplaza el objeto completo en vez de combinarlo.
export const baseOpenGraph = {
  type: "website" as const,
  locale: "es_CR",
  siteName,
};
