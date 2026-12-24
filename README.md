# Deep

Landing de Deep, un SaaS de automatización para negocios locales: pedidos por WhatsApp,
inventario y compras, caja y marketing automático en un solo sistema. Hecho con
[Next.js](https://nextjs.org/) (App Router), React y Tailwind CSS.

Incluye siete demos funcionales, conectadas entre sí:

- `/demos/panel`: panel del día. Junta ventas, pedidos, pendientes y avisos de los demás módulos.
- `/demos/citas`: reservas en línea, agenda y recordatorios.
- `/demos/clientes`: historial, tarjeta de lealtad y cupones.
- `/demos/marketing`: campañas por WhatsApp, calendario de publicaciones y reseñas.
- `/demos/menu`: menú digital con carrito y pedido por WhatsApp (menú real de Soda 506).
- `/demos/caja`: control de ventas y gastos con utilidad, margen, consejos y exportación a CSV.
- `/demos/inventario`: inventario desde la foto de una factura, que se transcribe con Claude y se
  revisa antes de guardar. La imagen original se guarda en el navegador (IndexedDB).

El contenido de la landing (módulos, automatizaciones, precios, preguntas) está en
`src/app/data/landing.ts`. La estrategia del producto está en `docs/estrategia-saas.md`.

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de producción
npm run lint
```

## Configuración

- `NEXT_PUBLIC_SITE_URL`: URL pública del sitio (por ejemplo `https://tudominio.com`), usada
  en los metadatos, `sitemap.xml` y `robots.txt`. Se lee **durante el build** (las páginas
  son estáticas). En Vercel, si no se define, se usa el dominio de producción del proyecto.
- `ANTHROPIC_API_KEY`: activa la lectura automática de facturas (`/api/facturas/transcribir`,
  modelo `claude-opus-5-6`). Sin ella, la demo de inventario funciona con la factura de ejemplo o
  llenando los datos a mano. La clave se configura en las variables de entorno de Vercel; para
  desarrollo local: `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart`.
- El formulario de contacto envía a Formspree (`src/app/components/Footer.tsx`).

## Motores

Las reglas de cada servicio están en `src/lib/motores/`, sin interfaz ni acceso a datos: reciben el
estado y la fecha, y devuelven el estado nuevo.

- `pedidos`, `compras`, `citas`, `clientes`, `marketing`: un archivo por servicio.
- `negocio.ts`: las automatizaciones. Decide qué más cambia cuando entra un pedido o se atiende una
  cita, qué hay que hacer hoy y cómo cerró el día.
- `almacen.ts`: guarda en el navegador. Es la pieza que se cambia al pasar a una base de datos.
- `ejemplo.ts`: una soda y un salón ficticios. Sus teléfonos empiezan con 0000 para no escribirle a nadie.

`npm test` corre las pruebas. Los mensajes se abren en WhatsApp y los envía la persona; el envío
automático necesita la API de WhatsApp Business y todavía no existe.

## Diseño

La marca nace de la rueda de carreta costarricense: la «d» de Deep es una rueda, y cada
negocio tiene la suya, generada a partir de su nombre.

- **Tokens:** `src/app/globals.css`. Los estilos de la portada, en `src/app/landing.css`.
- **Rueda y logo:** `src/lib/marca/rueda.ts` dibuja la rueda (SVG), el logo y el canto. El mismo
  nombre da siempre la misma rueda.
- **Símbolos:** `src/lib/marca/simbolos.ts` dibuja trece símbolos de Costa Rica. Cada demo lleva uno
  que explica para qué sirve (`demos` en `src/app/data/landing.ts`). Son solo de Deep, no de DeepBug.
- **3D:** `src/lib/marca/escena.ts`, con three.js. Se descarga aparte; mientras carga, sin WebGL o
  con ahorro de datos queda la rueda en SVG.
- **Letras:** Gabarito para títulos y Atkinson Hyperlegible Next para texto.
- **Color de acción:** solo el naranja carreta (`--accion`).
- **Efectos:** vidrio solo en lo que flota sobre una escena, relieve solo en controles, y todo
  respeta «reducir movimiento».
- **Modo oscuro:** `data-tema` en `<html>`. Sigue al sistema hasta que la persona elige con el
  botón. Los colores de cada modo están en `globals.css`; no escribir colores fijos en las páginas.
- **Voz:** de vos, con frases cortas y palabras de todos los días. Lo que aún no existe se dice.

## App con sesión

Las cuentas por negocio, el equipo y las invitaciones usan Supabase. Cómo correrlo en local y
conectarlo en producción: `docs/supabase.md`.

**Para arrancar el piloto:** ver [`docs/pendientes.md`](docs/pendientes.md) (cuentas, variables y trámites pendientes).
