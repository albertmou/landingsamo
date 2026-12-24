-- Pruebas del piloto: cobros y membresías.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a7', 'ana7@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b7', 'beto7@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c7', 'caro7@pruebas.deep.test', 'authenticated', 'authenticated');
create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a7' when 'beto' then '00000000-0000-0000-0000-0000000000b7' else '00000000-0000-0000-0000-0000000000c7' end,
    'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.v (k text primary key, v text);
grant all on pg_temp.v to anon, authenticated;
create function pg_temp.g(k text) returns text language sql as $$ select v from pg_temp.v where pg_temp.v.k = g.k $$;
grant execute on function pg_temp.g(text) to anon, authenticated;
create function pg_temp.hoy() returns date language sql as $$ select (now() at time zone 'America/Costa_Rica')::date $$;

select pg_temp.como('ana');
insert into pg_temp.v select 'A', public.crear_negocio('Soda Ana', 'soda', '88887777');
reset role;
select is((select plan_id || ' · ' || (proximo_cobro = piloto_hasta) from public.suscripciones s join public.negocios n on n.id = s.negocio_id where n.id = pg_temp.g('A')::uuid),
  'negocio · true', 'cada negocio nuevo nace con plan Negocio y el primer cobro al terminar el piloto');
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.g('A')::uuid, '00000000-0000-0000-0000-0000000000c7', 'empleado');
insert into pg_temp.v select 'slug', slug from public.negocios where id = pg_temp.g('A')::uuid;

set local role anon;
select is((select string_agg(nombre || ' ' || precio, ', ' order by orden) from public.planes), 'Esencial 15000.00, Negocio 29000.00', 'los planes y precios son públicos');
reset role;

-- Plan y equipo ----------------------------------------------------------------------------
select pg_temp.como('caro');
select throws_ok(format($$select public.elegir_plan(%L, 'esencial')$$, pg_temp.g('A')), '42501', null, 'una empleada no cambia el plan');
select is((select count(*)::int from public.pagos), 0, 'ni ve los pagos');
select pg_temp.como('ana');
select throws_like(format($$select public.elegir_plan(%L, 'esencial')$$, pg_temp.g('A')), 'Ese plan permite menos personas%', 'no se puede bajar a un plan con menos personas que el equipo');
select throws_ok(format($$select public.elegir_plan(%L, 'oro')$$, pg_temp.g('A')), 'P0001', 'Ese plan no existe', 'ni elegir un plan inventado');

-- Pagar por SINPE --------------------------------------------------------------------------
select throws_ok(format($$select public.reportar_pago(%L, '')$$, pg_temp.g('A')), 'P0001', null, 'hay que escribir el comprobante');
insert into pg_temp.v select 'p1', public.reportar_pago(pg_temp.g('A')::uuid, ' 2027031500123 ');
select is((select estado || ' · ' || monto || ' · ' || metodo || ' · ' || referencia from public.pagos), 'reportado · 29000.00 · sinpe · 2027031500123', 'el pago queda en revisión, por el precio del plan');
select throws_like(format($$select public.reportar_pago(%L, '999')$$, pg_temp.g('A')), 'Ya hay un pago en revisión%', 'no se reportan dos a la vez');
select throws_ok(format($$select public._aprobar_pago(%L)$$, pg_temp.g('p1')), '42501', null, 'el dueño no puede aprobarse su propio pago');
reset role;
select public._aprobar_pago(pg_temp.g('p1')::uuid);
select is((select n.estado::text || ' · ' || (s.proximo_cobro = (greatest(n.piloto_hasta, pg_temp.hoy()) + interval '1 month')::date) from public.negocios n join public.suscripciones s on s.negocio_id = n.id where n.id = pg_temp.g('A')::uuid),
  'activa · true', 'al aprobarlo, la membresía queda activa por un mes más desde el fin del piloto');
select lives_ok(format($$select public._aprobar_pago(%L)$$, pg_temp.g('p1')), 'aprobarlo dos veces no hace nada');
select is((select count(*)::int from public.eventos where negocio_id = pg_temp.g('A')::uuid and accion = 'pago aprobado'), 1, 'ni suma otro mes');

-- Ciclo de estados -------------------------------------------------------------------------
update public.suscripciones set proximo_cobro = pg_temp.hoy() - 1 where negocio_id = pg_temp.g('A')::uuid;
select is(public.ciclo_membresias() ->> 'atrasadas', '1', 'si vence el mes sin pago, pasa a atrasada');
select is((select texto from public.mensajes where tipo = 'cobro'), format('Deep: la membresía de Soda Ana está pendiente (₡29 000). Pagá antes del %s para no pasar a solo lectura. Abrí Deep → Membresía.', to_char(pg_temp.hoy() + 7, 'DD/MM')),
  'y le llega un aviso de cobro al WhatsApp del negocio');
select is(public.ciclo_membresias() ->> 'avisos', '0', 'un solo aviso por día');
select pg_temp.como('caro');
select lives_ok(format($$insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (%L, 'venta', 'x', 1)$$, pg_temp.g('A')), 'atrasada, se sigue trabajando normal');
reset role;
update public.suscripciones set atrasada_desde = pg_temp.hoy() - 8 where negocio_id = pg_temp.g('A')::uuid;
select is(public.ciclo_membresias() ->> 'solo_lectura', '1', 'a los 8 días de atraso, pasa a solo lectura');
select is((select count(*)::int from public.mensajes where tipo = 'cobro' and texto like '%pasó a solo lectura%'), 1, 'y se avisa ese mismo día, aunque ya hubiera salido el aviso de atraso');
select pg_temp.como('caro');
select throws_like(format($$insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (%L, 'venta', 'x', 1)$$, pg_temp.g('A')), 'Tu membresía está en solo lectura%', 'en solo lectura no se anota nada nuevo');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid), 1, 'pero se sigue viendo todo');
set local role anon;
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'X', '', false, '', '[]')$$, pg_temp.g('slug')),
  'P0001', 'Este negocio no está recibiendo pedidos en línea', 'y el catálogo público no recibe pedidos');
reset role;

-- Pasarela ---------------------------------------------------------------------------------
select is(public.pago_de_pasarela('evt_1', pg_temp.g('A')::uuid, 29000, 'tx_1', true), 'aprobado', 'un pago con tarjeta avisado por la pasarela se aprueba solo');
select is((select estado::text from public.negocios where id = pg_temp.g('A')::uuid), 'activa', 'y el negocio vuelve a estar activo');
select is(public.pago_de_pasarela('evt_1', pg_temp.g('A')::uuid, 29000, 'tx_1', true), 'repetido', 'el mismo aviso dos veces no cobra ni suma dos veces');

-- Cancelar ---------------------------------------------------------------------------------
select pg_temp.como('ana');
select lives_ok(format($$select public.cancelar_membresia(%L)$$, pg_temp.g('A')), 'el dueño cancela cuando quiera');
reset role;
select is((select n.estado::text || ' · ' || (s.borrar_desde - pg_temp.hoy()) from public.negocios n join public.suscripciones s on s.negocio_id = n.id where n.id = pg_temp.g('A')::uuid),
  'cancelada · 30', 'y tiene 30 días para exportar antes de que se borren los datos');

select * from finish();
rollback;
