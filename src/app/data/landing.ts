// Contenido de la landing de Deep. Todo el texto vive aquí para poder
// ajustarlo (precios, módulos, demos, preguntas) sin tocar el diseño.

import type { Simbolo } from "@/lib/marca/simbolos";

export type ModuleKey =
  | "pedidos"
  | "inventario"
  | "caja"
  | "citas"
  | "marketing"
  | "clientes";

export type Module = {
  key: ModuleKey;
  name: string;
  pitch: string;
  features: string[];
  demo: string;
};

// El orden importa: cada módulo es una capa de la rueda, de afuera hacia el
// centro. Son seis, igual que las capas de src/lib/marca/rueda.ts.
export const modules: Module[] = [
  {
    key: "pedidos",
    name: "Pedidos y catálogo",
    pitch: "Tus clientes ven el menú o catálogo en su celular y el pedido te llega completo por WhatsApp.",
    features: ["Catálogo con fotos y precios", "Total calculado y notas del cliente", "Enlace y código QR para compartir"],
    demo: "/demos/menu",
  },
  {
    key: "inventario",
    name: "Inventario y compras",
    pitch: "Tomale una foto a la factura del proveedor y tu inventario queda al día. Deep avisa cuando algo se acaba.",
    features: ["Facturas leídas desde una foto", "La foto original queda guardada", "Pedido al proveedor listo para enviar"],
    demo: "/demos/inventario",
  },
  {
    key: "citas",
    name: "Citas y reservas",
    pitch: "Tus clientes escogen el espacio en línea y vos les recordás la cita con un toque.",
    features: ["Reservas a cualquier hora", "Recordatorios por WhatsApp", "Cambios de hora sin choques"],
    demo: "/demos/citas",
  },
  {
    key: "marketing",
    name: "Marketing automático",
    pitch: "Escribí la promoción una vez y Deep prepara un mensaje para cada cliente, con su nombre y su cupón.",
    features: ["Campañas por WhatsApp", "Calendario de publicaciones", "Pedido de reseñas en Google"],
    demo: "/demos/marketing",
  },
  {
    key: "clientes",
    name: "Clientes y fidelización",
    pitch: "Mirá quiénes te compran seguido y dales razones para volver.",
    features: ["Historial de cada cliente", "Tarjeta de lealtad digital", "Cupones para cumpleaños y regresos"],
    demo: "/demos/clientes",
  },
  {
    key: "caja",
    name: "Caja y finanzas",
    pitch: "Anotá ventas y gastos en segundos y mirá cuánto te queda de verdad cada mes.",
    features: ["Tu ganancia del mes, siempre a la vista", "Consejos según tus números", "Archivo listo para tu contador"],
    demo: "/demos/caja",
  },
];

export const problems = [
  {
    title: "Pedidos que se pierden en el chat",
    text: "Mensajes, audios y fotos de un menú viejo. Al final del día no sabés bien qué se vendió.",
  },
  {
    title: "Cuentas en un cuaderno",
    text: "Se vende bien, pero a fin de mes no está claro cuánto quedó ni en qué se fue la plata.",
  },
  {
    title: "Se acaba el producto sin aviso",
    text: "Te das cuenta cuando un cliente lo pide, y toca comprar a la carrera.",
  },
  {
    title: "Clientes que no llegan a la cita",
    text: "La agenda está en una libreta, nadie les recuerda, y ese espacio ya no se vende.",
  },
  {
    title: "No hay tiempo para las redes",
    text: "Sabés que conviene publicar promociones, pero primero hay que atender.",
  },
  {
    title: "Clientes que no vuelven",
    text: "No hay forma de saber quién dejó de venir ni de invitarlo otra vez.",
  },
];

export type Automation = {
  id: string;
  label: string;
  trigger: string;
  steps: string[];
  result: string;
};

export const automations: Automation[] = [
  {
    id: "pedido",
    label: "Llega un pedido",
    trigger: "Un cliente hace un pedido desde tu catálogo",
    steps: [
      "Te llega completo por WhatsApp, con total y notas",
      "La venta queda anotada en la caja",
      "Se descuenta del inventario lo que se usó",
    ],
    result: "El pedido, la caja y el inventario quedan al día.",
  },
  {
    id: "stock",
    label: "Se acaba un producto",
    trigger: "Un producto baja de su cantidad mínima",
    steps: [
      "Recibís un aviso antes de quedarte sin nada",
      "Deep prepara la orden de compra para ese proveedor",
      "La enviás por WhatsApp con un toque",
    ],
    result: "Comprás a tiempo, sin contar estantes a mano.",
  },
  {
    id: "cita",
    label: "Mañana hay cita",
    trigger: "Falta un día para una cita agendada",
    steps: [
      "Deep escribe el recordatorio con el día y la hora",
      "Lo enviás por WhatsApp con un toque",
      "Si el cliente pide otra hora, la movés sin chocar con nadie",
    ],
    result: "Menos ausencias y menos llamadas.",
  },
  {
    id: "volver",
    label: "Un cliente no vuelve",
    trigger: "Un cliente lleva más de 30 días sin venir",
    steps: [
      "Deep lo nota en el historial de clientes",
      "Prepara un mensaje con un cupón a su nombre",
      "Vos ves cuántos clientes regresaron",
    ],
    result: "Tus clientes saben que los esperás de vuelta.",
  },
];

// Cada demo lleva un símbolo de Costa Rica que explica para qué sirve.
export const demos: { key: string; href: string; etiqueta: string; titulo: string; simbolo: Simbolo; porque: string }[] = [
  { key: "panel", href: "/demos/panel", etiqueta: "panel del día", titulo: "Ver todo conectado", simbolo: "crestones", porque: "Desde los Crestones se ve lejos. Desde el panel, todo tu día." },
  { key: "pedidos", href: "/demos/menu", etiqueta: "menú digital", titulo: "Hacer un pedido", simbolo: "carreta", porque: "La carreta llevó el café al puerto. Esta te trae los pedidos." },
  { key: "inventario", href: "/demos/inventario", etiqueta: "inventario", titulo: "Subir una factura con una foto", simbolo: "perezoso", porque: "Comprar con calma, como el perezoso, y no a la carrera." },
  { key: "citas", href: "/demos/citas", etiqueta: "citas", titulo: "Reservar una cita", simbolo: "yiguirro", porque: "El yigüirro anuncia la lluvia. Deep, la cita de mañana." },
  { key: "marketing", href: "/demos/marketing", etiqueta: "campañas", titulo: "Preparar una campaña", simbolo: "marimba", porque: "Cuando suena la marimba, la gente se acerca." },
  { key: "clientes", href: "/demos/clientes", etiqueta: "clientes", titulo: "Conocer a tus clientes", simbolo: "guaria", porque: "La guaria vuelve a florecer cada año. Que tus clientes también vuelvan." },
  { key: "caja", href: "/demos/caja", etiqueta: "caja", titulo: "Ver la caja del mes", simbolo: "esferas", porque: "Las esferas son casi perfectas. Tus cuentas también pueden cerrar redondas." },
];

export const industries: { name: string; text: string; simbolo: Simbolo }[] = [
  { simbolo: "cafe", name: "Sodas y restaurantes", text: "Menú digital, pedidos por WhatsApp y control de ingredientes." },
  { simbolo: "guanacaste", name: "Pulperías y minisúper", text: "Inventario, compras a proveedores y caja del día." },
  { simbolo: "morpho", name: "Salones y barberías", text: "Agenda en línea, recordatorios y clientes frecuentes." },
  { simbolo: "venado", name: "Ferreterías y tiendas", text: "Catálogo, existencias y pedidos por WhatsApp." },
  { simbolo: "colibri", name: "Panaderías y repostería", text: "Encargos por WhatsApp, insumos y clientes frecuentes." },
  { simbolo: "manati", name: "Servicios profesionales", text: "Citas, recordatorios y seguimiento de clientes." },
];

export const steps = [
  {
    title: "Diagnóstico gratis",
    text: "Te visitamos o te llamamos para entender qué te quita tiempo y plata.",
  },
  {
    title: "Lo dejamos listo",
    text: "Cargamos tu catálogo, tus productos y tus precios por vos.",
  },
  {
    title: "Te enseñamos a usarlo",
    text: "Una capacitación corta para vos y tu equipo, con los datos de tu propio negocio.",
  },
  {
    title: "Seguimos en contacto",
    text: "Nos escribís por WhatsApp cuando tengás dudas o necesités un cambio.",
  },
];

export type Plan = {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  highlight?: boolean;
};

// Precios de lanzamiento: hipótesis para validar con los negocios piloto.
export const plans: Plan[] = [
  {
    name: "Piloto",
    price: "Gratis",
    period: "por 3 meses",
    description: "Para los primeros negocios que prueben Deep y nos digan qué mejorar.",
    features: [
      "Todas las herramientas disponibles",
      "Configuración y capacitación incluidas",
      "Ayuda directa por WhatsApp",
      "A cambio, tu opinión sincera",
    ],
    cta: "Probar gratis",
    highlight: true,
  },
  {
    name: "Esencial",
    price: "₡15 000",
    period: "al mes",
    description: "Para ordenar pedidos y ventas.",
    features: ["Pedidos y catálogo", "Caja y finanzas", "Para 1 persona", "Ayuda por WhatsApp"],
    cta: "Elegir Esencial",
  },
  {
    name: "Negocio",
    price: "₡29 000",
    period: "al mes",
    description: "Para manejar todo el negocio desde un solo lugar.",
    features: [
      "Todo lo de Esencial",
      "Inventario y compras",
      "Citas y reservas",
      "Automatizaciones, para hasta 3 personas",
    ],
    cta: "Elegir Negocio",
  },
];

export const faqs = [
  {
    q: "¿Necesito computadora?",
    a: "No. Deep está hecho para usarse desde el celular. También funciona en computadora y tablet.",
  },
  {
    q: "¿Funciona con mi WhatsApp de siempre?",
    a: "Sí. Los pedidos llegan a tu número actual y los mensajes a tus clientes salen de ahí mismo. No hay que cambiar de número.",
  },
  {
    q: "¿De quién son mis datos?",
    a: "Son tuyos. Los guardamos de forma segura, no los vendemos ni los compartimos, y podés descargarlos cuando querás.",
  },
  {
    q: "¿Hacen facturación electrónica?",
    a: "Todavía no, pero está en nuestros planes. Mientras tanto, podés descargar tus ventas en un archivo para tu contador.",
  },
  {
    q: "¿Hay que firmar contrato?",
    a: "No. Pagás mes a mes y podés cancelar cuando querás. Los tres meses del plan Piloto son gratis y sin compromiso.",
  },
  {
    q: "¿Qué es el plan Piloto?",
    a: "Usás Deep gratis durante 3 meses mientras lo terminamos de construir. A cambio, nos contás qué te sirve, qué no y qué te hace falta.",
  },
];

export const businessTypes = [
  "Soda o restaurante",
  "Pulpería o minisúper",
  "Salón o barbería",
  "Ferretería o tienda",
  "Panadería o repostería",
  "Servicios profesionales",
  "Otro",
];

export const caseStudy = {
  name: "Soda 506",
  place: "San Antonio de Escazú",
  text: "Primero diseñamos la imagen y las promociones de Soda 506. Después usamos su menú real para la demo de pedidos por WhatsApp. De negocios como ese salen las ideas de Deep.",
  images: [1, 2, 3].map((n) => ({
    src: `/portafolio/Soda506/Soda506P${n}.jpg`,
    width: 1080,
    height: 1350,
    alt: `Pieza gráfica de Soda 506, número ${n}`,
  })),
};
