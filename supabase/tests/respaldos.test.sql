-- Pruebas de la semana 5: cupones y respaldos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a5', 'ana5@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c5', 'caro5@pruebas.deep.test', 'authenticated', 'authenticated');

create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a5' else '00000000-0000-0000-0000-0000000000c5' end,
    'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.v (k text primary key, v text);
grant all on pg_temp.v to authenticated;
create function pg_temp.g(k text) returns text language sql as $$ select v from pg_temp.v where pg_temp.v.k = g.k $$;
grant execute on function pg_temp.g(text) to authenticated;

select pg_temp.como('ana');
insert into pg_temp.v select 'A', public.crear_negocio('Soda Ana', 'soda', '88885555');
reset role;
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.g('A')::uuid, '00000000-0000-0000-0000-0000000000c5', 'empleado');

-- Datos de varias tablas, relacionados entre sí
select pg_temp.como('ana');
insert into public.clientes (negocio_id, nombre, telefono, acepta) values (pg_temp.g('A')::uuid, 'Luis', '87776666', true);
insert into pg_temp.v select 'cli', id from public.clientes where telefono = '87776666';
insert into public.visitas (negocio_id, cliente_id, ref, fecha, monto) values (pg_temp.g('A')::uuid, pg_temp.g('cli')::uuid, 'v1', current_date, 5000);
insert into public.productos (negocio_id, clave, nombre, unidad, existencias) values (pg_temp.g('A')::uuid, 'arroz|kg', 'Arroz', 'kg', 10);
insert into public.servicios (negocio_id, nombre, minutos, precio) values (pg_temp.g('A')::uuid, 'Almuerzo', 30, 3500);
insert into public.citas (negocio_id, nombre, telefono, fecha, hora, minutos, precio) values (pg_temp.g('A')::uuid, 'Luis', '87776666', current_date + 1, '10:00', 30, 3500);
select pg_temp.como('caro');
insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (pg_temp.g('A')::uuid, 'venta', 'Almuerzos', 20000);

-- Cupones --------------------------------------------------------------------------------
insert into pg_temp.v select 'k1', codigo from public.dar_cupon(pg_temp.g('cli')::uuid, 'Cumpleaños', 15, 10);
select matches(pg_temp.g('k1'), '^CUM[2-9A-HJ-NP-Z]{4}$', 'el cupón lleva el motivo y 4 caracteres fáciles de leer');
select is((select codigo from public.dar_cupon(pg_temp.g('cli')::uuid, 'Cumpleaños', 15, 10)), pg_temp.g('k1'),
  'si ya tiene uno vigente por el mismo motivo, no se duplica');
select is((select cliente || ' · ' || descuento from public.usar_cupon(pg_temp.g('A')::uuid, lower(pg_temp.g('k1')))), 'Luis · 15',
  'una empleada canjea el cupón (sin importar mayúsculas)');
select throws_like(format($$select * from public.usar_cupon(%L, %L)$$, pg_temp.g('A'), pg_temp.g('k1')), 'Ese cupón ya se usó%', 'no se puede usar dos veces');
select throws_ok(format($$select * from public.usar_cupon(%L, 'NOEXISTE')$$, pg_temp.g('A')), 'P0001', 'Ese cupón no existe', 'un código inventado no sirve');
select throws_ok(format($$select * from public.dar_cupon(%L, 'X', 150, 10)$$, pg_temp.g('cli')), 'P0001', null, 'no hay descuentos de más de 100%');

-- Respaldos ------------------------------------------------------------------------------
select throws_ok(format($$select public.exportar_respaldo(%L)$$, pg_temp.g('A')), '42501', null, 'una empleada no descarga respaldos');
select throws_ok(format($$select public.restaurar_respaldo(%L, '{}')$$, pg_temp.g('A')), '42501', null, 'ni los restaura');
select throws_ok($$select public.respaldos_diarios()$$, '42501', null, 'ni corre los respaldos diarios');

select pg_temp.como('ana');
create temp table copia as select public.exportar_respaldo(pg_temp.g('A')::uuid) as d;
select is((select d -> 'tablas' -> 'movimientos_caja' -> 0 ->> 'concepto' from copia), 'Almuerzos', 'el respaldo incluye la caja de todo el equipo');
select is((select jsonb_array_length(d -> 'tablas' -> 'cupones') || ' cupón, ' || jsonb_array_length(d -> 'tablas' -> 'citas') || ' cita' from copia), '1 cupón, 1 cita',
  'y cupones, citas y las demás tablas');
select ok((select not (d -> 'tablas' -> 'citas' -> 0 ? 'negocio_id') from copia), 'sin el id del negocio dentro de cada fila');

-- Se pierde todo... y se restaura
delete from public.clientes where negocio_id = pg_temp.g('A')::uuid;
delete from public.productos where negocio_id = pg_temp.g('A')::uuid;
delete from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid;
update public.citas set notas = 'cambiada' where negocio_id = pg_temp.g('A')::uuid;
select is(public.restaurar_respaldo(pg_temp.g('A')::uuid, (select d from copia)), 7, 'restaurar devuelve cuántas filas volvieron');
select is((select count(*)::int from public.visitas v join public.clientes c on c.id = v.cliente_id where c.negocio_id = pg_temp.g('A')::uuid), 1,
  'el cliente vuelve con su visita');
select is((select existencias from public.productos where negocio_id = pg_temp.g('A')::uuid), 10.000::numeric(14,3), 'el inventario vuelve');
select is((select creado_por::text from public.movimientos_caja where negocio_id = pg_temp.g('A')::uuid), '00000000-0000-0000-0000-0000000000c5',
  'la caja vuelve con quién la anotó');
select is((select notas from public.citas where negocio_id = pg_temp.g('A')::uuid), '', 'lo cambiado después vuelve a como estaba');
select is((select motivo || ' · ' || filas from public.respaldos where negocio_id = pg_temp.g('A')::uuid), 'antes de restaurar · 2',
  'antes de restaurar se guardó una copia de lo que había, para poder deshacer');

select throws_ok(format($$select public.restaurar_respaldo(%L, '{"formato":"otro"}')$$, pg_temp.g('A')), 'P0001', 'Ese archivo no es un respaldo de Deep',
  'un archivo que no es un respaldo se rechaza');
select throws_like(format($$select public.restaurar_respaldo(%L, %L)$$, pg_temp.g('A'),
  jsonb_set((select d from copia), '{tablas,productos,0,existencias}', '"mucho"')), 'El respaldo tiene datos que no calzan%',
  'un respaldo dañado se rechaza sin cambiar nada');

select * from finish();
rollback;
