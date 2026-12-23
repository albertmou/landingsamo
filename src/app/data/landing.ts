// Contenido de la landing de Deep. Todo el texto vive aquí para poder
// ajustarlo (precios, estados de cada módulo, preguntas) sin tocar el diseño.

export type ModuleStatus = "Demo disponible" | "En desarrollo" | "Próximamente";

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
  status: ModuleStatus;
  demo?: string;
};

// El orden importa: cada módulo es una capa de la rueda, de afuera hacia el
// centro. Son seis, igual que las capas de src/lib/marca/rueda.ts.
export const modules: Module[] = [
  {
    key: "pedidos",
    name: "Pedidos y catálogo",
    pitch: "Tu menú o catálogo en el celular del cliente, con pedidos que llegan completos a tu WhatsApp.",
    features: ["Catálogo con fotos y precios", "Carrito y pedido armado", "Link y código QR para compartir"],
    status: "Demo disponible",
    demo: "/demos/menu",
  },
  {
    key: "inventario",
    name: "Inventario y compras",
    pitch: "Tomale una foto a la factura del proveedor y tu inventario se actualiza, sin escribir línea por línea.",
    features: ["Facturas leídas desde una foto", "La imagen original queda guardada", "Existencias y costos al día"],
    status: "Demo disponible",
    demo: "/demos/inventario",
  },
  {
    key: "citas",
    name: "Citas y reservas",
    pitch: "Tus clientes reservan solos y reciben el recordatorio, para que no se te vacíe la agenda.",
    features: ["Agenda en línea 24/7", "Recordatorios por WhatsApp", "Menos ausencias y llamadas"],
    status: "En desarrollo",
  },
  {
    key: "marketing",
    name: "Marketing automático",
    pitch: "Promociones y mensajes que salen solos en el momento justo, sin que tengás que acordarte.",
    features: ["Campañas por WhatsApp", "Publicaciones programadas", "Pedido de reseñas en Google"],
    status: "Próximamente",
  },
  {
    key: "clientes",
    name: "Clientes y fidelización",
    pitch: "Conocé a tus clientes frecuentes y dales razones para volver.",
    features: ["Historial de cada cliente", "Tarjeta de lealtad digital", "Cupones de cumpleaños"],
    status: "Próximamente",
  },
  {
    key: "caja",
    name: "Caja y finanzas",
    pitch: "El centro de todo. Registrá ventas y gastos en segundos y mirá cuánto ganás de verdad cada mes.",
    features: ["Utilidad y margen al instante", "Consejos según tus números", "Exportá para tu contador"],
    status: "Demo disponible",
    demo: "/demos/caja",
  },
];

export const problems = [
  {
    title: "Pedidos que se pierden en el chat",
    text: "Mensajes, audios y fotos del menú que nadie actualiza. Al final del día no sabés qué se vendió.",
  },
  {
    title: "Cuentas en un cuaderno",
    text: "Se vende bien, pero a fin de mes no queda claro cuánto se ganó ni a dónde se fue la plata.",
  },
  {
    title: "Se acaba el producto sin aviso",
    text: "Te das cuenta cuando un cliente lo pide. Las compras al proveedor se hacen a ojo y de urgencia.",
  },
  {
    title: "Citas por llamada y clientes que no llegan",
    text: "La agenda vive en la cabeza o en una libreta, y cada ausencia es dinero perdido.",
  },
  {
    title: "Redes sociales sin tiempo",
    text: "Sabés que deberías publicar y hacer promociones, pero el día no alcanza para atender y además vender en línea.",
  },
  {
    title: "Clientes que no vuelven",
    text: "No hay forma de saber quién dejó de venir ni de invitarlo de nuevo.",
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
      "Te llega completo a WhatsApp, con total y notas",
      "Se registra la venta en la caja",
      "Se descuenta del inventario lo que se usó",
    ],
    result: "Cero pedidos perdidos y la caja cuadra sola.",
  },
  {
    id: "stock",
    label: "Se acaba un producto",
    trigger: "Un producto baja de su cantidad mínima",
    steps: [
      "Recibís una alerta antes de quedarte sin nada",
      "Se arma la orden de compra para ese proveedor",
      "La enviás por WhatsApp o correo con un toque",
    ],
    result: "Compras a tiempo, sin contar estantes a mano.",
  },
  {
    id: "cita",
    label: "Mañana hay cita",
    trigger: "Falta un día para una cita agendada",
    steps: [
      "El cliente recibe un recordatorio por WhatsApp",
      "Puede confirmar o reprogramar con un toque",
      "Tu agenda se actualiza sola",
    ],
    result: "Menos ausencias y menos llamadas.",
  },
  {
    id: "volver",
    label: "Un cliente no vuelve",
    trigger: "Un cliente frecuente lleva 30 días sin comprar",
    steps: [
      "Se detecta en el historial de clientes",
      "Se le envía un mensaje con un cupón",
      "Vos ves cuántos regresaron gracias a la campaña",
    ],
    result: "Clientes que vuelven sin que tengás que perseguirlos.",
  },
];

export const industries = [
  { name: "Sodas y restaurantes", text: "Menú digital, pedidos por WhatsApp y control de insumos." },
  { name: "Pulperías y minisúper", text: "Inventario, compras a proveedores y fiado bajo control." },
  { name: "Salones y barberías", text: "Agenda en línea, recordatorios y clientes frecuentes." },
  { name: "Ferreterías y tiendas", text: "Catálogo, existencias y cotizaciones rápidas." },
  { name: "Panaderías y repostería", text: "Encargos, producción del día y entregas." },
  { name: "Servicios profesionales", text: "Citas, cobros y seguimiento de clientes." },
];

export const steps = [
  {
    title: "Diagnóstico gratis",
    text: "Visitamos tu negocio o hablamos por llamada para entender qué te quita tiempo y dinero.",
  },
  {
    title: "Lo configuramos por ti",
    text: "Cargamos tu catálogo, tus productos y tus precios. No tenés que aprender nada técnico.",
  },
  {
    title: "Te enseñamos a usarlo",
    text: "Una capacitación corta para ti y tu equipo, en tu celular, con tu propio negocio.",
  },
  {
    title: "Te acompañamos",
    text: "Seguimos cerca, por WhatsApp, y ajustamos el sistema conforme tu negocio crece.",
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
    description: "Para los primeros negocios que nos ayuden a construir Deep.",
    features: [
      "Todos los módulos disponibles",
      "Configuración y capacitación incluidas",
      "Línea directa por WhatsApp",
      "A cambio de tu opinión honesta",
    ],
    cta: "Quiero ser piloto",
    highlight: true,
  },
  {
    name: "Esencial",
    price: "₡15 000",
    period: "al mes",
    description: "Para ordenar las ventas y los pedidos.",
    features: ["Pedidos y catálogo", "Caja y finanzas", "1 usuario", "Soporte por WhatsApp"],
    cta: "Empezar con Esencial",
  },
  {
    name: "Negocio",
    price: "₡29 000",
    period: "al mes",
    description: "Para automatizar el día a día completo.",
    features: [
      "Todo lo de Esencial",
      "Inventario y compras",
      "Citas y reservas",
      "Automatizaciones y hasta 3 usuarios",
    ],
    cta: "Empezar con Negocio",
  },
];

export const faqs = [
  {
    q: "¿Necesito computadora?",
    a: "No. Deep está pensado para usarse desde el celular. Si tenés computadora o tablet, también funciona ahí.",
  },
  {
    q: "¿Funciona con mi WhatsApp de siempre?",
    a: "Sí. Los pedidos y los recordatorios llegan a tu número actual. No tenés que cambiar de número ni instalar nada raro.",
  },
  {
    q: "¿Qué pasa con mis datos?",
    a: "Tus datos son tuyos. Los guardamos de forma segura, no los vendemos ni los compartimos, y podés descargarlos cuando querás.",
  },
  {
    q: "¿Hacen facturación electrónica?",
    a: "Todavía no. Está en nuestros planes porque sabemos que es una necesidad real. Mientras tanto, Deep exporta tus ventas para tu contador.",
  },
  {
    q: "¿Tengo que firmar un contrato?",
    a: "No. Pagás mes a mes y podés cancelar cuando querás. El programa piloto es gratis y sin compromiso.",
  },
  {
    q: "¿Qué significa ser negocio piloto?",
    a: "Usás Deep gratis durante 3 meses mientras lo terminamos de construir. A cambio, nos contás qué funciona, qué no y qué te falta.",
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
  text: "Empezamos con el diseño de su identidad y sus promociones. Su menú real es la base de nuestra demo de pedidos por WhatsApp: así nace Deep, de problemas concretos de negocios como este.",
  images: [1, 2, 3].map((n) => ({
    src: `/portafolio/Soda506/Soda506P${n}.jpg`,
    width: 1080,
    height: 1350,
    alt: `Pieza gráfica de Soda 506, número ${n}`,
  })),
};
