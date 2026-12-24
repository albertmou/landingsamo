# WhatsApp automático (Meta WhatsApp Cloud API)

Deep manda los mensajes automáticos desde **un número de WhatsApp Business de Deep**, a nombre de
cada negocio. Mientras no se conecte, todo funciona igual: cada mensaje se manda con un toque
desde el WhatsApp del negocio (botón «Enviar por WhatsApp»).

## Qué sale solo, cuando el negocio lo activa (Negocio y equipo → Mensajes automáticos)

| Mensaje | Cuándo | Plantilla |
| --- | --- | --- |
| Recordatorio de cita | El día antes, a las 9 a. m. (tarea diaria `/api/cron/recordatorios`) | `recordatorio_cita` |
| Aviso de pedido nuevo al dueño | Al instante, cuando entra un pedido por el catálogo | `aviso_pedido` |
| Aviso de cobro al dueño | Cada día que la membresía está atrasada (siempre, no se desactiva) | `aviso_cobro` |
| Campaña de marketing | Cuando el dueño toca «Enviar por WhatsApp automático» (o el día programado, a las 9 a. m.) | `promocion` |

Cada mensaje entra a la tabla `mensajes` una sola vez (no se repite aunque la tarea corra dos
veces), se reintenta hasta 3 veces si Meta falla por un problema temporal, y su estado (enviado,
entregado, leído, fallido) se actualiza con los avisos que manda Meta.

## Plantillas que hay que crear en Meta

WhatsApp no permite que un negocio escriba primero con texto libre: hay que usar plantillas
aprobadas. Crearlas en **WhatsApp Manager → Plantillas de mensajes**, idioma **Español (es)**, con
estos nombres y variables **en este orden** (el código manda los parámetros así):

**`recordatorio_cita`** (categoría Utilidad)
> Hola {{1}}, te recordamos tu cita de {{2}} en {{3}} {{4}} a las {{5}}. Para confirmarla o cambiarla, escribile al negocio al {{6}}.

1 nombre del cliente · 2 servicio · 3 negocio · 4 «mañana» · 5 hora (ej. 9:00 a. m.) · 6 WhatsApp del negocio

**Ojo con las respuestas:** los mensajes salen del número de Deep, así que si un cliente
responde, la respuesta llega al WhatsApp de Deep y no al negocio. Por eso las plantillas mandan
a escribirle al negocio. Conviene que el número de Deep tenga un mensaje de bienvenida o
respuesta automática que diga lo mismo, y revisarlo cada día durante el piloto.

**`aviso_pedido`** (categoría Utilidad)
> Nuevo pedido en {{1}}: {{2}}, por ₡{{3}}. Abrí Deep → Pedidos para aceptarlo.

1 negocio · 2 nombre de quien pidió · 3 total

**`promocion`** (categoría Marketing)
> Hola {{1}}, un mensaje de {{2}}: {{3}}

1 nombre del cliente · 2 negocio · 3 el mensaje de la campaña, ya con su cupón

**`aviso_cobro`** (categoría Utilidad)
> Deep: la membresía de {{1}} está pendiente (₡{{2}}). Pagá antes del {{3}} para seguir usando todo. Abrí Deep → Membresía.

1 negocio · 2 monto · 3 fecha límite (o «hoy»)

Meta revisa las plantillas de Marketing con más cuidado y cobra más por cada mensaje de esa
categoría. Si rechaza `promocion` por ser muy abierta, se puede proponer un texto más fijo y
ajustar los parámetros en `encolar_campana` (migración de mensajes).

## Variables de entorno (Vercel, solo servidor)

| Variable | De dónde sale |
| --- | --- |
| `WHATSAPP_TOKEN` | Token permanente de un usuario del sistema (Meta Business → Usuarios del sistema) con permiso `whatsapp_business_messaging` |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Manager → número → «Identificador del número de teléfono» |
| `WHATSAPP_APP_SECRET` | App de Meta → Configuración → Básica → «Clave secreta de la app». Con ella se verifica la firma de cada aviso |
| `WHATSAPP_VERIFY_TOKEN` | Un texto al azar que inventás vos; se pega igual en la configuración del webhook |
| `WHATSAPP_IDIOMA` | Opcional, por defecto `es` |

## Webhook

En la app de Meta → WhatsApp → Configuración → Webhook:

- URL de devolución de llamada: `https://<dominio>/api/webhooks/whatsapp`
- Token de verificación: el mismo `WHATSAPP_VERIFY_TOKEN`
- Suscribirse al campo `messages`.

## Probar sin Meta

`WHATSAPP_API_URL` permite apuntar a un servidor de prueba que imite la API (así se probó: el
recordatorio, el aviso de pedido y la campaña llegaron con la plantilla y los parámetros
correctos, y los avisos de estado firmados cambiaron el estado del mensaje).

## Tareas programadas

`vercel.json` tiene dos, una vez al día (alcanza con el plan gratuito de Vercel):

- `/api/cron/diario` a las 3 a. m. de Costa Rica: respaldos.
- `/api/cron/recordatorios` a las 9 a. m.: recordatorios de mañana, campañas programadas para hoy
  y reintentos.

Los avisos de pedidos y las campañas que se mandan «ahora» no esperan a la tarea: salen apenas
se crean.
