# Deep

Landing de Deep, un SaaS de automatización para negocios locales: pedidos por WhatsApp,
inventario y compras, caja y marketing automático en un solo sistema. Hecho con
[Next.js](https://nextjs.org/) (App Router), React y Tailwind CSS.

Incluye dos demos funcionales:

- `/demos/menu`: menú digital con carrito y pedido por WhatsApp (menú real de Soda 506).
- `/demos/caja`: control de ventas y gastos con utilidad, margen y exportación a CSV.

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
- El formulario de contacto envía a Formspree (`src/app/components/Footer.tsx`).

## Diseño

El sistema de diseño viene de DeepBug, la revista tech de Deep: fondo casi negro, Fraunces
para títulos, Space Grotesk para texto, Space Mono para código y una retícula de circuito
de fondo. Hay un solo acento, el azul petróleo de marca (`--bug`, `#2a5a7a`), y su versión
clara (`--bug-light`) para texto sobre negro. Los tokens están en `src/app/globals.css`.
