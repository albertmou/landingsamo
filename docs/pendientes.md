# Pendientes de tu parte para arrancar el piloto

Todo el código del plan está hecho y probado: las 5 semanas del MVP y los 4 bloques del piloto.
Lo que sigue depende de cuentas, decisiones y trámites que solo vos podés hacer. Está en el
orden en que conviene hacerlo. Las guías detalladas están en `docs/`.

## 1. Revisar y unir los pull requests (hoy)

Están encadenados: cada uno va encima del anterior.

| PR | Qué trae |
| --- | --- |
| #24 | Política de privacidad, términos y consentimiento. **Esperá al abogado** (punto 5). |
| #25 | Semana 1: cuentas, negocios, equipo e invitaciones |
| #26 | Semana 2: caja e inventario, facturas con su original |
| #27 | Semana 3: catálogo con QR y pedidos |
| #28 | Semana 4: agenda, reservas y clientes |
| #29 | Semana 5: panel del día, respaldos, bienvenida y ayuda |
| #30 | Piloto: WhatsApp automático y marketing |
| #31 | Piloto: cobros y membresías |
| #32 | Piloto: panel interno de soporte |

Uní #25 a `main`. GitHub ofrece cambiar la base de #26 a `main`: aceptá y uní #26. Repetí hasta
#32. Si preferís revisar todo junto, uní #32 sobre #31 y así hacia atrás, y al final #25 a
`main`.

Hasta que configures Supabase (punto 2), el sitio público sigue igual y `/app` muestra «La app
todavía no está conectada». No se rompe nada al unir.

## 2. Producción: Supabase y Vercel (1 a 2 horas) · guía: `docs/supabase.md`

1. Crear el proyecto en supabase.com: **plan Pro** (incluye respaldos y verificación en dos
   pasos), región EE. UU. este.
2. Aplicar las migraciones: `npx supabase link` y `npx supabase db push`.
3. **Authentication**:
   - Site URL y Redirect URLs con el dominio.
   - Plantillas de correo con `supabase/templates/codigo.html`.
   - **SMTP propio**, por ejemplo Resend (el de Supabase manda muy pocos correos por hora).
   - **Multi-Factor → TOTP** activado.
4. **Variables en Vercel** (Settings → Environment Variables). Después de cambiar una que empieza
   con `NEXT_PUBLIC_`, hay que volver a desplegar.

| Variable | Para qué | ¿Ya? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Conectar la app | ☐ |
| `SUPABASE_SECRET_KEY` | Tareas programadas y avisos (solo servidor) | ☐ |
| `CRON_SECRET` | Proteger las tareas programadas: inventá un texto largo al azar | ☐ |
| `ANTHROPIC_API_KEY` | Leer facturas con IA | ☐ |
| `NEXT_PUBLIC_WHATSAPP_SOPORTE` | Botón de soporte en Ayuda | ☐ |
| `NEXT_PUBLIC_SINPE_DEEP`, `NEXT_PUBLIC_SINPE_NOMBRE` | Cobro por SINPE Móvil | ☐ |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | WhatsApp automático (punto 4) | ☐ |
| `PAGOS_ENLACE_TARJETA`, `PAGOS_WEBHOOK_SECRET` | Pago con tarjeta (punto 6) | ☐ |

5. Las tareas programadas ya están en `vercel.json` (respaldo a las 3 a. m. y recordatorios a las
   9 a. m., una vez al día, alcanza con el plan gratuito de Vercel).
6. **Probar en producción:**
   - entrar con tu correo y crear un negocio de prueba;
   - subir una factura real: es lo único que no se pudo probar sin la clave de Anthropic.

## 3. Tu cuenta de soporte (10 minutos) · guía: `docs/soporte.md`

1. Entrá una vez a Deep con tu correo.
2. En Supabase → SQL Editor, agregate a `equipo_deep`:
   ```sql
   insert into public.equipo_deep (usuario_id, nombre)
   select id, 'Tu nombre' from auth.users where email = 'tu correo';
   ```
3. Abrí `/soporte`, escaneá el QR con tu app de autenticación y listo.

## 4. WhatsApp automático (1 a 2 semanas, por las aprobaciones de Meta) · guía: `docs/whatsapp.md`

Sin esto todo funciona: los mensajes se mandan con un toque desde el celular de cada negocio.

1. Cuenta de **Meta Business verificada** y un **número de WhatsApp Business para Deep** (que no
   esté usado en la app normal de WhatsApp).
2. Crear la app en developers.facebook.com con el producto WhatsApp.
3. Pedir la aprobación de las **4 plantillas**: `recordatorio_cita`, `aviso_pedido`,
   `aviso_cobro` y `promocion`. El texto exacto y el orden de las variables están en la guía.
4. Configurar el webhook en `https://<dominio>/api/webhooks/whatsapp`.
5. Poner las 4 variables `WHATSAPP_*` en Vercel.
6. **Revisar a diario el WhatsApp de Deep:** si un cliente responde a un recordatorio o a una
   campaña, la respuesta llega ahí. Conviene una respuesta automática que mande a escribirle al
   negocio.

## 5. Legal (antes de recibir datos de clientes reales)

1. Que un abogado revise el PR #24 (privacidad y términos). Ojo: ahora los términos deberían
   mencionar:
   - el cobro mensual y los estados de la membresía (atrasada, solo lectura, cancelada, borrado a
     los 30 días), tal como funcionan en `docs/cobros.md`;
   - que soporte solo ve los datos con permiso del dueño;
   - que los mensajes automáticos salen del número de Deep.
2. Completar `src/app/data/legal.ts`: **nombre legal** (persona o sociedad), **cédula**, **correo**
   y **WhatsApp**. Mientras falten, las páginas muestran el aviso de borrador.
3. Si vas a tratar datos de clientes de otros negocios a escala, consultá con el abogado la
   inscripción de la base de datos ante la PRODHAB (Ley 8968).

## 6. Cobros (antes del 24 de mayo, cuando termina el piloto) · guía: `docs/cobros.md`

1. **SINPE Móvil:** definir el número de Deep y ponerlo en `NEXT_PUBLIC_SINPE_DEEP`. Con eso ya se
   puede cobrar. Cada pago lo confirmás en `/soporte` comparándolo con el banco.
2. **Pasarela de tarjeta:** elegir entre ONVO Pay y Tilopay (comparar comisiones y si permiten
   cobro recurrente) y abrir la cuenta. Después hay que adaptar un solo archivo
   (`src/lib/cobros/pasarela.ts`) a su formato. Pedímelo con la documentación de la que elijas.
3. **Factura electrónica:** inscribirte en Hacienda (si no lo estás) y elegir un proveedor
   autorizado con API. Cada pago aprobado necesita su comprobante; la columna para guardarlo ya
   existe, pero falta conectar el proveedor.
4. **Precios:** son hipótesis (Esencial ₡15 000, Negocio ₡29 000). Validalos en las entrevistas de
   las semanas 6 y 12. Cambiarlos es editar la tabla `planes`, sin programar.

## 7. Operación del piloto

- **15 al 26 de febrero:** prueba con 3 negocios conocidos (el criterio del plan es «dos semanas
  sin fallas graves»).
- **Febrero:** reclutar los 5 primeros negocios para el 1 de marzo y los otros 5 antes del 31.
- **Semana 1 de cada negocio:** puesta en marcha en persona. El panel tiene los «primeros pasos».
- **Cada semana:** revisar el uso en `/soporte` (días activos y conteos por negocio).
- **Cada trimestre:** probar a restaurar un respaldo en un negocio de prueba.

## Lo que quedó fuera o sin probar

- **Lectura real de facturas con IA:** falta `ANTHROPIC_API_KEY`. Si falla, la factura se llena a
  mano y la foto igual se guarda.
- **Envío real por Meta:** se probó con un servidor que imita su API; falta la cuenta y las
  plantillas aprobadas.
- **Pasarela de tarjeta y factura electrónica:** faltan tus decisiones (punto 6).
- **Límite de facturas con IA por mes según el plan:** no está aplicado. Hoy solo se limitan los
  módulos y la cantidad de personas.
- **Respuestas de los clientes por WhatsApp:** no se procesan solas (por ejemplo, confirmar una
  cita respondiendo «sí»). Es una buena mejora para después del piloto.
