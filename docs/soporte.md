# Panel interno de soporte (`/soporte`)

Para el equipo de Deep. Muestra todos los negocios con su estado, plan y uso de los últimos 7
días (solo conteos), los pagos por SINPE para confirmar, y los negocios cancelados listos para
borrar.

## Agregar a alguien del equipo de Deep

1. La persona entra una vez a Deep con su correo (en `/entrar`), para que exista su cuenta.
2. En Supabase → SQL Editor:
   ```sql
   insert into public.equipo_deep (usuario_id, nombre)
   select id, 'Nombre' from auth.users where email = 'correo@deep.cr';
   ```
3. Al abrir `/soporte`, Deep le pide inscribir una app de autenticación (Google Authenticator,
   1Password, Authy…) escaneando un QR. Desde ahí, cada vez que entra pide el código de 6 números.

Para quitar a alguien: `delete from public.equipo_deep where usuario_id = '…';`

Requisitos en el proyecto de Supabase: **Authentication → Multi-Factor → TOTP** activado (en
local ya está en `supabase/config.jsonc`).

## Qué puede y qué no

- Sin el segundo paso verificado, las funciones del panel se niegan, aunque la persona esté en
  `equipo_deep`. A quien no es del equipo, `/soporte` le responde «no existe».
- Ve el estado, el uso, el equipo, los pagos y la bitácora de cada negocio.
- **No ve** la caja, los clientes, los pedidos ni nada del negocio, salvo que el dueño le dé
  acceso en **Negocio y equipo → Soporte de Deep** (48 horas, se puede quitar antes). Con
  acceso, solo lee; la base de datos no le deja cambiar nada.
- Confirmar o rechazar un pago, extender un piloto y borrar un negocio quedan en la bitácora
  del negocio con quién lo hizo.

## Confirmar pagos por SINPE

Cada pago reportado muestra el monto, el comprobante y el detalle que el negocio debía escribir
(«Deep <slug>»). Revisalo contra el estado de cuenta y tocá **Confirmar**; el negocio queda
activo por un mes más. Si no aparece, **Rechazar** con el motivo (el negocio lo ve).

## Borrar negocios

Los negocios cancelados que pasaron sus 30 días para exportar aparecen en «Por borrar». Al
borrar se eliminan sus archivos de facturas y todos sus datos. No se puede deshacer.
