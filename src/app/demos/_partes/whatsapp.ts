/** Abre WhatsApp con el mensaje escrito. Los teléfonos de ejemplo (0000…) no
 * existen: en ese caso WhatsApp deja elegir a quién enviarlo. */
export function abrirWhatsapp(mensaje: string, telefono = "") {
  const numero = /^[2-8]\d{7}$/.test(telefono) ? `506${telefono}` : "";
  window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener,noreferrer");
}
