-- Pruebas del piloto: mensajes automáticos y marketing.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a6', 'ana6@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c6', 'caro6@pruebas.deep.test', 'authenticated', 'authenticated');
create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a6' else '00000000-0000-0000-0000-0000000000c6' end,
    'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.v (k text primary key, v text);
grant all on pg_temp.v to anon, authenticated;
create function pg_temp.g(k text) returns text language sql as $$ select v from pg_temp.v where pg_temp.v.k = g.k $$;
grant execute on function pg_temp.g(text) to anon, authenticated;

select pg_temp.como('ana');
insert into pg_temp.v select 'A', public.crear_negocio('Soda Ana', 'soda', '88886666');
reset role;
insert into pg_temp.v select 'slug', slug from public.negocios where id = pg_temp.g('A')::uuid;
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.g('A')::uuid, '00000000-0000-0000-0000-0000000000c6', 'empleado');
select pg_temp.como('ana');
insert into public.articulos (negocio_id, nombre, precio) values (pg_temp.g('A')::uuid, 'Casado', 3500);
insert into public.clientes (negocio_id, nombre, telefono, acepta) values
  (pg_temp.g('A')::uuid, 'Luis Mora', '87776666', true), (pg_temp.g('A')::uuid, 'Rosa', '86665555', false);
reset role;
insert into pg_temp.v select 'casado', id from public.articulos where negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'luis', id from public.clientes where telefono = '87776666' and negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'rosa', id from public.clientes where telefono = '86665555' and negocio_id = pg_temp.g('A')::uuid;

-- Aviso de pedidos --------------------------------------------------------------------
set local role anon;
select public.crear_pedido_publico(pg_temp.g('slug'), 'Marta', '', false, '', jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('casado'), 'cantidad', 2)));
reset role;
select is((select count(*)::int from public.mensajes), 0, 'sin activar el aviso, un pedido no manda mensajes');
select pg_temp.como('caro');
update public.negocios set avisos = '{"pedidos": true}' where id = pg_temp.g('A')::uuid;
reset role;
select is((select avisos ->> 'pedidos' from public.negocios where id = pg_temp.g('A')::uuid), 'false', 'una empleada no cambia los avisos');
select pg_temp.como('ana');
update public.negocios set avisos = '{"recordatorios": true, "pedidos": true}' where id = pg_temp.g('A')::uuid;
set local role anon;
select public.crear_pedido_publico(pg_temp.g('slug'), 'Pepe', '', false, 'sin sal', jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('casado'), 'cantidad', 1)));
reset role;
select is((select telefono || ' · ' || plantilla || ' · ' || texto from public.mensajes), '88886666 · aviso_pedido · Nuevo pedido en Soda Ana: Pepe, por ₡3 500. Abrí Deep → Pedidos para aceptarlo.',
  'con el aviso activado, el dueño recibe un mensaje por cada pedido nuevo');
select pg_temp.como('caro');
select is((select count(*)::int from public.mensajes), 0, 'una empleada no ve los mensajes');
select pg_temp.como('ana');
select is((select count(*)::int from public.mensajes), 1, 'la dueña sí');
select throws_ok($$update public.mensajes set estado = 'enviado'$$, '42501', null, 'y nadie cambia la cola desde la app');

-- Campañas -----------------------------------------------------------------------------
insert into public.campanas (negocio_id, nombre, publico, texto, descuento, dias) values (pg_temp.g('A')::uuid, 'Vuelta a clases', 'todos', 'Hola {nombre}', 10, 15);
reset role;
insert into pg_temp.v select 'camp', id from public.campanas where negocio_id = pg_temp.g('A')::uuid;
select pg_temp.como('caro');
select is((select count(*)::int from public.campanas), 0, 'una empleada no ve campañas');
select throws_ok(format($$insert into public.campanas (negocio_id, nombre, publico, texto) values (%L, 'X', 'todos', 'x')$$, pg_temp.g('A')), '42501', null, 'ni las crea');
select pg_temp.como('ana');
select is((select count(*)::int from public.dar_cupones(array[pg_temp.g('luis')::uuid], 'Vuelta a clases', 10, 15)), 1, 'cupones para varios clientes de una vez');
insert into public.campana_envios (negocio_id, campana_id, cliente_id, mensaje) values (pg_temp.g('A')::uuid, pg_temp.g('camp')::uuid, pg_temp.g('luis')::uuid, 'Hola Luis');
select throws_ok(format($$insert into public.campana_envios (negocio_id, campana_id, cliente_id, mensaje) values (%L, %L, %L, 'Hola Rosa')$$,
  pg_temp.g('A'), pg_temp.g('camp'), pg_temp.g('rosa')), 'P0001', 'Ese cliente no aceptó recibir promociones', 'nunca a alguien que no dio permiso');
select is(public.encolar_campana(pg_temp.g('camp')::uuid), 1, 'mandar la campaña por WhatsApp la pone en la cola');
select is(public.encolar_campana(pg_temp.g('camp')::uuid), 0, 'una segunda vez no duplica nada');
select is((select plantilla || ' · ' || (parametros ->> 0) || ' · ' || (parametros ->> 1) from public.mensajes where tipo = 'campana'), 'promocion · Luis · Soda Ana',
  'con la plantilla de promoción, el nombre y el negocio');

-- Cuando sale, queda marcado ------------------------------------------------------------
reset role;
update public.mensajes set estado = 'enviado' where tipo = 'campana';
select ok((select enviado_en is not null from public.campana_envios where cliente_id = pg_temp.g('luis')::uuid), 'al salir el mensaje, el envío de la campaña queda marcado');
insert into public.citas (negocio_id, nombre, telefono, fecha, hora, minutos, precio) values (pg_temp.g('A')::uuid, 'Luis', '87776666', current_date + 1, '10:00', 30, 0);
insert into pg_temp.v select 'cita', id from public.citas where negocio_id = pg_temp.g('A')::uuid;
insert into public.mensajes (negocio_id, tipo, ref, telefono, plantilla, texto) values (pg_temp.g('A')::uuid, 'recordatorio', pg_temp.g('cita') || '@' || (current_date + 1), '87776666', 'recordatorio_cita', 'x');
update public.mensajes set estado = 'entregado' where tipo = 'recordatorio';
select ok((select recordada from public.citas where id = pg_temp.g('cita')::uuid), 'y un recordatorio enviado marca la cita como recordada');

-- Un respaldo restaurado no avisa pedidos viejos ------------------------------------------
select pg_temp.como('ana');
create temp table copia as select public.exportar_respaldo(pg_temp.g('A')::uuid) d;
reset role;
delete from public.mensajes;
select pg_temp.como('ana');
select lives_ok(format($$select public.restaurar_respaldo(%L, %L)$$, pg_temp.g('A'), (select d from copia)), 'se restaura con campañas incluidas');
select is((select count(*)::int from public.mensajes), 0, 'y no se manda ningún aviso de los pedidos restaurados');

select * from finish();
rollback;
