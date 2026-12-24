# Cobros y membresías

## Estados

| Estado | Cuándo | Qué puede hacer el negocio |
| --- | --- | --- |
| Piloto | Los primeros 90 días, sin tarjeta | Todo |
| Activa | Pago al día | Lo de su plan |
| Atrasada | Venció el mes (o el piloto) sin pago, hasta 7 días | Todo, con aviso arriba y un WhatsApp diario |
| Solo lectura | Más de 7 días sin pago, hasta 30 días | Ver y exportar; nada nuevo. El catálogo y la agenda públicos no reciben pedidos ni reservas |
| Cancelada | El dueño cancela o pasan 30 días en solo lectura | Exportar por 30 días |

Los cambios los hace la tarea diaria `/api/cron/diario` (3 a. m. de Costa Rica) con
`ciclo_membresias()`. Un pago aprobado devuelve el negocio a **activa** desde cualquier estado y
suma un mes desde el próximo cobro (o desde hoy si ya había vencido). La base de datos bloquea
lo que no se puede hacer en solo lectura, aunque la app se equivoque.

**Los datos de un negocio cancelado no se borran solos.** Pasados los 30 días (`borrar_desde`),
el panel interno de soporte lo muestra en «Por borrar» para que Deep lo confirme a mano.

## Planes

En la tabla `planes`: precio, módulos y cantidad de personas. Cambiar un precio o un límite se
hace ahí (SQL o panel de Supabase), sin programar. Durante el piloto se tiene todo. Después,
el menú y las páginas muestran solo los módulos del plan y no se puede aceptar a más personas
de las que permite.

## Formas de pago

**SINPE Móvil (lista para usar).** El dueño ve el monto, el número de Deep y el texto para el
detalle, y escribe el número de comprobante. El pago queda «en revisión» hasta que Deep lo
confirma en el panel interno de soporte, comparándolo con el estado de cuenta.

Variables (Vercel; como empiezan con `NEXT_PUBLIC_`, hay que volver a desplegar al cambiarlas):

- `NEXT_PUBLIC_SINPE_DEEP`: número de SINPE Móvil de Deep.
- `NEXT_PUBLIC_SINPE_NOMBRE`: nombre que aparece al hacer el SINPE.

**Tarjeta (falta elegir la pasarela).** Stripe no abre cuentas a empresas de Costa Rica; el plan
compara ONVO Pay y Tilopay. Ya está todo lo de Deep:

- `PAGOS_ENLACE_TARJETA`: el enlace de pago de la pasarela. Deep le agrega `?referencia=<id del negocio>`.
- `/api/webhooks/pagos`: recibe el aviso de pago aprobado o rechazado, verifica la firma
  (`PAGOS_WEBHOOK_SECRET`) y aprueba el pago una sola vez aunque el aviso llegue repetido.

Al elegir la pasarela, lo único que cambia es `src/lib/cobros/pasarela.ts`: `traducirAviso`
(su formato → el de Deep) y `firmaValida` (su forma de firmar). Hoy acepta este formato,
firmado con HMAC-SHA256 del cuerpo en el encabezado `x-deep-firma`:

```json
{ "id": "evt_123", "tipo": "pago.aprobado", "referencia_negocio": "<id del negocio>", "monto": 29000, "transaccion": "tx_9" }
```

Para el cobro automático cada mes (suscripción con tarjeta guardada) hace falta que la pasarela
lo ofrezca; el estado `proveedor_id` de `suscripciones` está para guardar ese id.

## Factura electrónica

Cada pago aprobado necesita su comprobante electrónico de Hacienda. Falta elegir un proveedor
autorizado (por ejemplo los que se integran por API). La columna `pagos.comprobante_electronico`
guarda la clave del comprobante cuando se emita.
