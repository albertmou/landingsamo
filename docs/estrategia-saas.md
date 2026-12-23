# Deep: estrategia del SaaS para negocios locales

Documento de trabajo. Resume qué problemas queremos resolver, qué servicios podemos ofrecer,
en qué orden construirlos y cómo validar que alguien los paga.

## 1. La idea en una frase

Un sistema simple, pensado para el celular y conectado a WhatsApp, que automatiza el día a día
de los negocios pequeños: pedidos, caja, inventario, compras, citas y marketing. Lo vendemos con
acompañamiento cercano: nosotros lo configuramos y enseñamos a usarlo.

**Por qué puede funcionar:** las herramientas grandes (ERP, POS internacionales) son caras,
complejas y están pensadas para otro tipo de negocio. El negocio del pueblo vive en WhatsApp,
SINPE Móvil y un cuaderno. Ahí está el hueco.

## 2. Problemas que vemos en el pueblo

| Problema | Quién lo sufre | Costo para el negocio |
| --- | --- | --- |
| Pedidos desordenados por WhatsApp (audios, fotos del menú, mensajes sueltos) | Sodas, restaurantes, panaderías | Pedidos perdidos o equivocados, tiempo al teléfono |
| Cuentas en cuaderno o Excel | Casi todos | No saben cuánto ganan; mezclan plata personal y del negocio |
| Inventario a ojo, compras de urgencia | Pulperías, minisúper, ferreterías | Producto agotado, compras caras, mermas |
| Fiado sin control | Pulperías | Plata que no vuelve |
| Agenda en libreta, ausencias | Salones, barberías, servicios | Horas vacías pagadas |
| Pagos por SINPE Móvil difíciles de conciliar | Todos | Revisar el teléfono uno por uno, errores, estafas con comprobantes falsos |
| Redes sociales abandonadas | Todos | Menos clientes nuevos |
| Clientes que dejan de venir sin que nadie lo note | Todos | Ventas que se pierden en silencio |
| Facturación electrónica obligatoria | Negocios formales | Pagan un sistema aparte o al contador |

## 3. Catálogo de servicios

### A. Módulos del SaaS (ingreso recurrente)

| Módulo | Qué resuelve | Estado |
| --- | --- | --- |
| **Pedidos y catálogo** | Menú o catálogo en línea, carrito, pedido armado que llega a WhatsApp, link y QR | Demo lista (`/demos/menu`) |
| **Caja y finanzas** | Ventas, gastos por categoría, utilidad, margen, consejos según los números, cierre de caja, exportar para el contador | Demo lista (`/demos/caja`) |
| **Inventario y compras** | Existencias desde la foto de la factura (transcrita con IA y revisada por la persona), costos, stock mínimo, órdenes de compra | Demo lista (`/demos/inventario`), con aviso de mínimo y orden de compra |
| **Citas y reservas** | Agenda en línea, recordatorios por WhatsApp, confirmación | Demo lista (`/demos/citas`) |
| **Marketing automático** | Campañas por WhatsApp, publicaciones programadas, pedir reseñas en Google | Demo lista (`/demos/marketing`); envío automático por construir |
| **Clientes y fidelización** | Historial por cliente, tarjeta de lealtad digital, cupones, reactivación | Demo lista (`/demos/clientes`) |

### B. Ideas de módulos para después (validar primero)

- **Conciliación de SINPE Móvil:** registrar cada pago recibido y marcar el pedido como pagado.
  Es un dolor muy local y diferenciador. Hay que investigar qué se puede leer de forma legal y
  confiable (notificaciones del banco, correos, APIs bancarias si existen).
- **Fiado / cuentas por cobrar:** quién debe, cuánto, recordatorio amable por WhatsApp.
- **Facturación electrónica (Hacienda):** muy pedida, pero exige cumplir la normativa vigente,
  certificados y mantenimiento constante. Opciones: integrarse con un proveedor ya autorizado
  en lugar de construirlo desde cero.
- **Consejos financieros con IA:** la demo ya da consejos con reglas fijas (`src/app/demos/caja/insights.ts`).
  Un paso siguiente es que la IA redacte un resumen mensual en lenguaje simple a partir de esos mismos
  cálculos, sin inventar cifras.
- **Resumen diario por WhatsApp:** al cierre, el dueño recibe ventas, gastos, utilidad y alertas.
  Barato de construir y muy visible.
- **Entregas:** asignar pedidos a un repartidor y avisar al cliente.
- **Cotizaciones:** para ferreterías y servicios, con PDF enviado por WhatsApp.

### C. Servicios con acompañamiento (ingreso por proyecto)

Estos financian el arranque y nos meten en los negocios:

- **Puesta en marcha:** cargar catálogo, productos y precios; capacitación. Cobro único.
- **Automatizaciones a la medida:** flujos específicos (por ejemplo, conectar una hoja de cálculo
  existente, avisos internos, reportes para el contador).
- **Marketing gestionado:** diseño de piezas (como lo hecho con Soda 506), calendario de
  publicaciones y campañas. Mensual.
- **Sitio web y presencia digital:** página simple, Google Business Profile, reseñas.
- **Charlas y talleres:** alfabetización digital para comerciantes. Abre puertas en el pueblo.

## 4. Prioridad de construcción

Criterio: dolor frecuente × facilidad de construir × qué tan fácil es demostrar el valor.

1. **Ahora (MVP para los pilotos):** pedidos + caja conectados (un pedido crea la venta),
   cuentas multi-negocio con inicio de sesión, panel del día, resumen diario por WhatsApp.
2. **Siguiente:** inventario y compras (descontar con cada venta, alertas, orden de compra),
   citas y recordatorios.
3. **Después:** clientes y fidelización, marketing automático, conciliación de SINPE.
4. **Evaluar:** facturación electrónica vía proveedor autorizado.

## 5. Modelo de negocio (hipótesis)

| Plan | Precio de lanzamiento | Incluye |
| --- | --- | --- |
| Piloto | Gratis 3 meses | Todo lo disponible, a cambio de feedback |
| Esencial | ₡15 000 / mes | Pedidos, caja, 1 usuario |
| Negocio | ₡29 000 / mes | Todo + inventario, citas, automatizaciones, 3 usuarios |
| Puesta en marcha | Cobro único por definir | Configuración y capacitación |

Los precios de la landing están en `src/app/data/landing.ts` y son hipótesis: hay que
validarlos con los pilotos. Costos variables a vigilar: mensajes de WhatsApp Business (Meta
cobra por conversación), hosting y base de datos por negocio.

## 6. Cómo validar

- **Programa piloto:** 5 a 10 negocios del pueblo, de 2 o 3 tipos distintos (por ejemplo sodas,
  pulperías y salones). Gratis 3 meses.
- **Qué medir:**
  - ¿Lo usan cada día? (días activos por semana)
  - Pedidos recibidos por el sistema vs. por chat
  - Horas que dicen ahorrar por semana
  - ¿Pagarían al terminar el piloto y cuánto? (preguntarlo en el mes 2)
- **Señal de éxito:** al menos la mitad de los pilotos acepta pagar al terminar.
- **Fuente de leads:** el formulario de la landing (Formspree, `#contacto`) y visitas en persona.

## 7. Base técnica sugerida

Reutilizar lo que ya funciona en DeepBug:

- **Next.js + Supabase** (Postgres, Auth y Row Level Security) para separar los datos de cada
  negocio de forma segura (multi-tenant por `business_id`).
- **WhatsApp:** empezar con enlaces `wa.me` (gratis, como la demo). Pasar a la WhatsApp Business
  Platform de Meta solo cuando se necesiten mensajes automáticos (recordatorios, campañas); exige
  verificación del negocio y plantillas aprobadas.
- **Vercel** para el despliegue y crons para recordatorios y resúmenes diarios.
- Diseño: el sistema propio de Deep que usa la landing (ver «Diseño» en el README).

### Lectura de facturas con IA

- Ruta `src/app/api/facturas/transcribir/route.ts`: recibe la foto o el PDF, pide a Claude
  (`claude-opus-5-6`, salida estructurada con el esquema de `src/lib/facturas/schema.ts`) los
  datos de la factura y los devuelve. No guarda el archivo.
- La persona siempre revisa antes de guardar; la imagen original queda junto a la transcripción.
- Costo estimado: del orden de 5 a 10 centavos de dólar por factura con `claude-opus-5-6` (una
  imagen de entrada y la respuesta con su razonamiento). Medirlo con los pilotos antes de fijar
  precios; si pesa, probar un esfuerzo menor (`effort: "low"`) contra facturas reales.
- Protecciones de la demo pública: solo acepta llamadas desde el propio sitio, tipos y tamaño
  limitados y un límite por IP en memoria. Para producción hace falta un límite compartido (KV o
  base de datos) y que la ruta exija sesión iniciada.

## 8. Riesgos

- **Adopción:** el cuaderno es gratis y conocido. Mitigación: configurarlo por ellos y mostrar
  ahorro concreto en la primera semana.
- **Soporte:** muchos negocios pequeños = muchas consultas. Mitigación: producto simple, videos
  cortos, FAQ, agrupar pilotos por tipo de negocio.
- **Dependencia de WhatsApp/Meta:** cambios de precio o reglas. Mitigación: que el sistema
  funcione aunque los mensajes automáticos se apaguen.
- **Normativa:** facturación electrónica y manejo de datos personales. Mitigación: no prometer
  facturación hasta tener un proveedor autorizado; política de privacidad clara.

## 9. Próximos pasos

1. Publicar la landing y recibir los primeros contactos de pilotos.
2. Visitar 10 negocios con las demos en el celular y anotar sus problemas reales.
3. Construir el MVP (punto 4.1) con cuentas por negocio en Supabase.
4. Arrancar el piloto con 5 negocios y revisar métricas cada 2 semanas.
