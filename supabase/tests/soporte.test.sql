-- Pruebas del piloto: panel interno de soporte.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a8', 'ana8@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000d8', 'soporte8@pruebas.deep.test', 'authenticated', 'authenticated');
insert into public.equipo_deep (usuario_id, nombre) values ('00000000-0000-0000-0000-0000000000d8', 'Soporte');
-- quien: ana | deep (sin segundo paso) | deep2 (con segundo paso)
create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a8' else '00000000-0000-0000-0000-0000000000d8' end,
    'role', 'authenticated', 'aal', case quien when 'deep2' then 'aal2' else 'aal1' end)::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.v (k text primary key, v text);
grant all on pg_temp.v to authenticated;
create function pg_temp.g(k text) returns text language sql as $$ select v from pg_temp.v where pg_temp.v.k = g.k $$;
grant execute on function pg_temp.g(text) to authenticated;

select pg_temp.como('ana');
insert into pg_temp.v select 'A', public.crear_negocio('Soda Ana', 'soda', '88889999');
insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (pg_temp.g('A')::uuid, 'venta', 'Almuerzos', 20000);
insert into public.clientes (negocio_id, nombre, telefono) values (pg_temp.g('A')::uuid, 'Luis', '87776666');
insert into pg_temp.v select 'pago', public.reportar_pago(pg_temp.g('A')::uuid, '123456');
select throws_ok($$select * from public.soporte_negocios()$$, '42501', null, 'un dueño no entra al panel de soporte');

-- Sin el segundo paso -----------------------------------------------------------------------
select pg_temp.como('deep');
select is(public.soy_deep(), '{"miembro": true, "verificado": false}'::jsonb, 'el equipo de Deep sin el segundo paso está identificado pero no verificado');
select throws_ok($$select * from public.soporte_negocios()$$, '42501', null, 'y no puede usar el panel');

-- Con el segundo paso -------------------------------------------------------------------------
select pg_temp.como('deep2');
select is((select nombre || ' · ' || estado || ' · ' || plan || ' · ' || personas || ' · ' || dias_activos || ' · ' || movimientos || ' · ' || pago_en_revision
           from public.soporte_negocios() where id = pg_temp.g('A')::uuid), 'Soda Ana · piloto · negocio · 1 · 1 · 1 · true',
  'con el segundo paso ve cada negocio, su plan y su uso (solo conteos)');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid), 0, 'pero sin permiso del dueño no ve la caja');
select is((select count(*)::int from public.clientes where negocio_id = pg_temp.g('A')::uuid), 0, 'ni los clientes');
select is((select referencia from public.soporte_pagos_pendientes()), '123456', 've los pagos por confirmar');
select throws_like(format($$select public.soporte_rechazar_pago(%L, '')$$, pg_temp.g('pago')), 'Escribí por qué%', 'rechazar un pago pide el motivo');
select lives_ok(format($$select public.soporte_aprobar_pago(%L)$$, pg_temp.g('pago')), 'confirma el pago');
reset role;
select is((select estado::text from public.negocios where id = pg_temp.g('A')::uuid), 'activa', 'y la membresía queda activa');
select is((select accion from public.eventos where negocio_id = pg_temp.g('A')::uuid and usuario_id = '00000000-0000-0000-0000-0000000000d8'), 'pago confirmado por Deep',
  'con quién lo confirmó en la bitácora del negocio');

-- Permiso del dueño ---------------------------------------------------------------------------
select pg_temp.como('deep2');
select throws_ok(format($$select public.dar_acceso_soporte(%L, 48)$$, pg_temp.g('A')), '42501', null, 'soporte no se da permiso a sí mismo');
select pg_temp.como('ana');
select lives_ok(format($$select public.dar_acceso_soporte(%L, 48)$$, pg_temp.g('A')), 'el dueño da acceso a soporte por 48 horas');
select pg_temp.como('deep2');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid), 1, 'con permiso, soporte ve la caja');
select throws_ok(format($$insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (%L, 'venta', 'x', 1)$$, pg_temp.g('A')), '42501', null,
  'pero no puede anotar ni cambiar nada');
select pg_temp.como('deep');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid), 0, 'ni con permiso sin el segundo paso');
select pg_temp.como('ana');
select lives_ok(format($$select public.quitar_acceso_soporte(%L)$$, pg_temp.g('A')), 'el dueño quita el acceso cuando quiera');
select pg_temp.como('deep2');
select is((select count(*)::int from public.clientes where negocio_id = pg_temp.g('A')::uuid), 0, 'y soporte deja de ver los datos');

-- Borrar ----------------------------------------------------------------------------------------
select throws_like(format($$select public.soporte_borrar_negocio(%L)$$, pg_temp.g('A')), 'Solo se borran negocios cancelados%', 'un negocio activo no se puede borrar');
reset role;
update public.negocios set estado = 'cancelada' where id = pg_temp.g('A')::uuid;
update public.suscripciones set borrar_desde = current_date - 2 where negocio_id = pg_temp.g('A')::uuid;
select pg_temp.como('deep2');
select lives_ok(format($$select public.soporte_borrar_negocio(%L)$$, pg_temp.g('A')), 'un negocio cancelado y vencido se borra, con su equipo');
reset role;
select is((select count(*)::int from public.clientes where negocio_id = pg_temp.g('A')::uuid) + (select count(*)::int from public.miembros where negocio_id = pg_temp.g('A')::uuid), 0,
  'y no queda nada de él');

select * from finish();
rollback;
