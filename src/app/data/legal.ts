// Datos de quien responde por Deep en los documentos legales. Completar antes
// de publicar: mientras haya campos vacíos, las páginas muestran el aviso de borrador.
export const responsable = {
  nombreLegal: "", // persona física o sociedad que firma los contratos
  cedula: "",
  correo: "",
  whatsapp: "",
  domicilio: "Escazú, San José, Costa Rica",
};

export const actualizado = "23 de diciembre de 2026";

export const esBorrador = !responsable.nombreLegal || !responsable.cedula || !responsable.correo;

export const contacto = () =>
  [responsable.correo && `el correo ${responsable.correo}`, responsable.whatsapp && `WhatsApp al ${responsable.whatsapp}`]
    .filter(Boolean)
    .join(" o ") || "los canales de contacto del sitio";
