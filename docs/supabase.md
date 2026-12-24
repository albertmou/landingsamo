# Base de datos y cuentas (Supabase)

La app con sesión (`/app`, `/entrar`, `/invitacion/...`) usa Supabase: Postgres con seguridad
por fila, cuentas con código por correo y, más adelante, archivos. Sin las variables de
entorno, esas páginas muestran "La app todavía no está conectada" y el resto del sitio sigue
igual.

## Qué hay en el repositorio

- `supabase/migrations/`: el esquema completo. `..._cuentas.sql` (negocios, miembros,
  invitaciones, bitácora) y `..._modulos.sql` (productos, facturas, caja, catálogo, pedidos,
  clientes, citas). Toda tabla lleva `negocio_id` y seguridad por fila.
- `supabase/migrations/..._facturas.sql`: el espacio privado `facturas` para los archivos
  originales (cada negocio en su carpeta) y `registrar_factura`, que guarda la factura, suma al
  inventario y anota el gasto en una sola operación.
- `supabase/migrations/..._pedidos.sql`: el catálogo público (`ver_catalogo`) y los pedidos sin
  cuenta (`crear_pedido_publico`), que calculan los precios en la base de datos; aceptar un pedido
  anota la venta, descuenta el inventario según la receta y registra al cliente; cancelarlo lo
  devuelve todo.
- `supabase/migrations/..._citas.sql`: la agenda pública (`ver_agenda`, sin datos de otros
  clientes) y las reservas sin cuenta (`reservar_cita_publica`). Una regla de la base de datos
  impide que dos citas activas se crucen. Marcar una cita como cumplida anota la venta y la visita
  del cliente; el estado no se puede cambiar a mano.
- `supabase/migrations/..._panel_respaldos.sql`: cupones (`dar_cupon`, `usar_cupon`) y respaldos:
  descargar, guardar, restaurar todo o nada (con una copia previa para deshacer) y un respaldo
  diario por negocio, que guarda los últimos 14.
- `supabase/migrations/..._mensajes_marketing.sql`: la cola de mensajes de WhatsApp (ver
  `docs/whatsapp.md`), los avisos que activa cada negocio y las campañas de marketing con sus
  envíos, solo a clientes que aceptaron promociones.
- `supabase/migrations/..._cobros.sql`: planes, suscripciones, pagos y el ciclo de estados de la
  membresía (ver `docs/cobros.md`).
- `supabase/migrations/..._soporte.sql`: el equipo de Deep, el panel interno con verificación en
  dos pasos y el acceso de soporte que da cada dueño (ver `docs/soporte.md`).
- `supabase/tests/`: 182 pruebas que se hacen pasar por dueños, empleados y visitantes y
  comprueban qué puede ver y cambiar cada uno, incluidos los archivos.
- `supabase/templates/codigo.html`: el correo con el código de 6 dígitos para entrar.
- `src/lib/supabase/tipos.ts`: tipos generados desde la base de datos (`npm run db:tipos`).

## Desarrollo local

Necesita Docker.

```bash
npx supabase start -x realtime,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta
npx supabase db reset      # aplica las migraciones desde cero
npm run test:db            # pruebas de seguridad
```

Crear `.env.local` con lo que imprime `supabase start`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY>
```

Los correos con el código llegan al buzón de prueba en http://127.0.0.1:54324.

## Producción (una vez)

1. Crear el proyecto en [supabase.com](https://supabase.com), plan Pro, región de EE. UU. este.
2. Aplicar las migraciones:
   ```bash
   npx supabase login
   npx supabase link --project-ref <id-del-proyecto>
   npx supabase db push
   ```
3. En **Authentication → URL Configuration**: Site URL con el dominio de Deep y, en
   Redirect URLs, `https://<dominio>/**`.
4. En **Authentication → Email Templates**, en "Magic Link" y "Confirm signup": asunto
   "Tu código para entrar a Deep" y el contenido de `supabase/templates/codigo.html`.
5. En **Authentication → SMTP Settings**: conectar un servicio de correo propio (por ejemplo
   Resend). El correo que trae Supabase envía muy pocos mensajes por hora y no alcanza para
   el piloto.
6. En Vercel → Settings → Environment Variables, agregar `NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase → Project Settings → API Keys) y volver a
   desplegar.

7. Agregar también estas variables, solo del servidor:
   - `SUPABASE_SECRET_KEY`: la clave secreta (Project Settings → API Keys). La usan únicamente las
     tareas programadas y los avisos de pasarelas, nunca una página.
   - `CRON_SECRET`: un texto al azar largo. Vercel lo manda en cada tarea programada de
     `vercel.json` (respaldo diario y recordatorios) y la ruta rechaza cualquier llamada sin él.
   - `ANTHROPIC_API_KEY`: para leer facturas con IA.
   - `NEXT_PUBLIC_WHATSAPP_SOPORTE`: el WhatsApp de soporte de Deep (8 dígitos), que aparece en
     la página de ayuda.

La clave secreta nunca debe ir en una variable que empiece con `NEXT_PUBLIC_`.

Además del respaldo diario dentro de la base (página Respaldos de cada negocio), el plan Pro de
Supabase guarda copias del proyecto completo durante 7 días. Una vez por trimestre conviene
probar a restaurar un respaldo en un negocio de prueba.

## Reglas de permisos

| Quién | Puede |
| --- | --- |
| Dueño | Todo en su negocio: datos, equipo, invitaciones, bitácora, borrar registros |
| Empleado | Leer y anotar en los módulos; en la caja ve solo lo que él anotó; no borra ni invita |
| Persona sin sesión | Solo ver una invitación con su enlace |
| Otro negocio | Nada |

Además, nadie puede cambiar el estado de la membresía desde la app (lo cambia Deep con los
cobros), un dueño no puede quitarse a sí mismo y cada cuenta puede tener hasta 3 negocios.
