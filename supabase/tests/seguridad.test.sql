-- Pruebas de seguridad por fila: cada persona ve y cambia solo lo que le toca.
-- Correr con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

-- Personas de prueba ------------------------------------------------------------
-- Ana es dueña de la Soda A, Beto es dueño de la Pulpería B, Caro será empleada de A.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'ana@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'beto@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'caro@pruebas.deep.test', 'authenticated', 'authenticated');

create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a1'
                      when 'beto' then '00000000-0000-0000-0000-0000000000b1'
                      else '00000000-0000-0000-0000-0000000000c1' end,
    'email', quien || '@pruebas.deep.test', 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.ids (nombre text primary key, id uuid);
grant all on pg_temp.ids to authenticated;

-- Crear negocios -----------------------------------------------------------------
select pg_temp.como('ana');
insert into pg_temp.ids select 'A', public.crear_negocio('Soda Ana', 'soda', '8888-1111');
select pg_temp.como('beto');
insert into pg_temp.ids select 'B', public.crear_negocio('Pulpería Beto', 'pulperia');
reset role;

select is((select rol::text from public.miembros where negocio_id = (select id from pg_temp.ids where nombre = 'A')), 'dueno',
  'quien crea el negocio queda como dueño');
select matches((select slug from public.negocios where id = (select id from pg_temp.ids where nombre = 'A')), '^soda-ana-[0-9a-f]{5}$',
  'el negocio recibe una dirección corta legible');
select is((select telefono from public.negocios where id = (select id from pg_temp.ids where nombre = 'A')), '88881111',
  'el teléfono se guarda solo con dígitos');

-- Aislamiento entre negocios -----------------------------------------------------
select pg_temp.como('ana');
select is((select count(*)::int from public.negocios), 1, 'Ana ve solo su negocio');
select is((select count(*)::int from public.negocios where id = (select id from pg_temp.ids where nombre = 'B')), 0,
  'Ana no ve el negocio de Beto');
select throws_ok(
  format($$insert into public.invitaciones (negocio_id) values (%L)$$, (select id from pg_temp.ids where nombre = 'B')),
  '42501', null, 'Ana no puede invitar gente al negocio de Beto');
select throws_ok(
  format($$insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) values (%L, 'venta', 'X', 100)$$, (select id from pg_temp.ids where nombre = 'B')),
  '42501', null, 'Ana no puede anotar en la caja de Beto');

-- Invitaciones -----------------------------------------------------------------
insert into public.invitaciones (negocio_id, nombre) select id, 'Caro' from pg_temp.ids where nombre = 'A';
reset role;
create table pg_temp.tok as select token from public.invitaciones where negocio_id = (select id from pg_temp.ids where nombre = 'A');
grant select on pg_temp.tok to anon, authenticated;

set local role anon;
select is((select estado from public.ver_invitacion((select token from pg_temp.tok))), 'valida',
  'la invitación se puede ver sin sesión, con su token');
select throws_ok($$select * from public.negocios$$, '42501', null, 'sin sesión no se puede leer ningún negocio');
select throws_ok($$select public.crear_negocio('X', 'soda')$$, '42501', null, 'sin sesión no se puede crear un negocio');
reset role;

select pg_temp.como('caro');
select is((select count(*)::int from public.negocios), 0, 'antes de aceptar, Caro no ve el negocio');
select is(public.aceptar_invitacion((select token from pg_temp.tok)), (select id from pg_temp.ids where nombre = 'A'),
  'Caro acepta la invitación');
select is((select count(*)::int from public.negocios), 1, 'después de aceptar, Caro ve el negocio de Ana');
select throws_ok(format($$select public.aceptar_invitacion(%L)$$, (select token from pg_temp.tok)),
  'P0001', null, 'una invitación no se puede usar dos veces');
select is((select count(*)::int from public.invitaciones), 0, 'una empleada no ve las invitaciones');
reset role;
select is((select rol::text from public.miembros where usuario_id = '00000000-0000-0000-0000-0000000000c1'), 'empleado',
  'Caro entra como empleada');

-- Permisos de empleado y de dueño ------------------------------------------------
select pg_temp.como('caro');
update public.negocios set nombre = 'Soda Caro';
reset role;
select is((select nombre from public.negocios where id = (select id from pg_temp.ids where nombre = 'A')), 'Soda Ana',
  'una empleada no puede cambiar el nombre del negocio');

select pg_temp.como('ana');
select throws_ok($$update public.negocios set estado = 'activa'$$, '42501', null, 'el dueño no puede cambiar su propia membresía');
select lives_ok($$update public.negocios set nombre = 'Soda Doña Ana'$$, 'el dueño sí puede cambiar el nombre');

-- Caja: el empleado ve solo lo que anotó -----------------------------------------
insert into public.movimientos_caja (negocio_id, tipo, concepto, monto, categoria)
  select id, 'gasto', 'Alquiler', 180000, 'Alquiler' from pg_temp.ids where nombre = 'A';
select pg_temp.como('caro');
insert into public.movimientos_caja (negocio_id, tipo, concepto, monto) select id, 'venta', 'Almuerzo', 3500 from pg_temp.ids where nombre = 'A';
select is((select count(*)::int from public.movimientos_caja), 1, 'la empleada ve solo la venta que ella anotó');
select throws_ok(
  format($$insert into public.movimientos_caja (negocio_id, tipo, concepto, monto, creado_por) values (%L, 'venta', 'X', 1, '00000000-0000-0000-0000-0000000000a1')$$,
    (select id from pg_temp.ids where nombre = 'A')),
  '42501', null, 'nadie puede anotar a nombre de otra persona');
select pg_temp.como('ana');
select is((select count(*)::int from public.movimientos_caja), 2, 'la dueña ve toda la caja');
select pg_temp.como('beto');
select is((select count(*)::int from public.movimientos_caja), 0, 'Beto no ve la caja de Ana');

-- Borrar: solo el dueño ------------------------------------------------------------
select pg_temp.como('caro');
insert into public.productos (negocio_id, clave, nombre) select id, 'tomate|kg', 'Tomate' from pg_temp.ids where nombre = 'A';
delete from public.productos;
reset role;
select is((select count(*)::int from public.productos where negocio_id = (select id from pg_temp.ids where nombre = 'A')), 1, 'una empleada no puede borrar productos');
select pg_temp.como('ana');
delete from public.productos;
reset role;
select is((select count(*)::int from public.productos where negocio_id = (select id from pg_temp.ids where nombre = 'A')), 0, 'la dueña sí puede borrar productos');

-- Referencias entre negocios -----------------------------------------------------
select pg_temp.como('beto');
insert into public.clientes (negocio_id, nombre, telefono) select id, 'Cliente de Beto', '87776666' from pg_temp.ids where nombre = 'B';
reset role;
insert into pg_temp.ids select 'clienteB', id from public.clientes where negocio_id = (select id from pg_temp.ids where nombre = 'B');
select pg_temp.como('ana');
select throws_ok(
  format($$insert into public.visitas (negocio_id, cliente_id, ref, fecha) values (%L, %L, 'x', current_date)$$,
    (select id from pg_temp.ids where nombre = 'A'), (select id from pg_temp.ids where nombre = 'clienteB')),
  '23503', null, 'una visita no puede apuntar a un cliente de otro negocio');

-- Equipo -----------------------------------------------------------------------------
delete from public.miembros where usuario_id = '00000000-0000-0000-0000-0000000000a1';
reset role;
select is((select count(*)::int from public.miembros where usuario_id = '00000000-0000-0000-0000-0000000000a1'), 1,
  'la dueña no puede quitarse a sí misma (el negocio nunca queda sin dueño)');

select pg_temp.como('ana');
select is((select count(*)::int from public.eventos), 3, 'la dueña ve la bitácora: negocio creado, invitación creada y aceptada');
select pg_temp.como('caro');
select is((select count(*)::int from public.eventos), 0, 'una empleada no ve la bitácora');
delete from public.miembros where usuario_id = '00000000-0000-0000-0000-0000000000c1';
reset role;
select is((select count(*)::int from public.miembros where usuario_id = '00000000-0000-0000-0000-0000000000c1'), 0,
  'una empleada puede salirse del negocio');

-- Límite de negocios por cuenta -------------------------------------------------------
select pg_temp.como('ana');
select public.crear_negocio('Segundo', 'otro');
select public.crear_negocio('Tercero', 'otro');
select throws_ok($$select public.crear_negocio('Cuarto', 'otro')$$, 'P0001', null, 'una cuenta puede tener hasta 3 negocios');
reset role;

select * from finish();
rollback;
