-- Pruebas de la semana 4: citas y clientes.
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a4', 'ana4@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b4', 'beto4@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c4', 'caro4@pruebas.deep.test', 'authenticated', 'authenticated');

create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a4'
                      when 'beto' then '00000000-0000-0000-0000-0000000000b4'
                      else '00000000-0000-0000-0000-0000000000c4' end,
    'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.v (k text primary key, v text);
grant all on pg_temp.v to anon, authenticated;
create function pg_temp.g(k text) returns text language sql as $$ select v from pg_temp.v where pg_temp.v.k = g.k $$;
grant execute on function pg_temp.g(text) to anon, authenticated;
-- Mañana en Costa Rica y su día de la semana: las pruebas no dependen de la fecha en que corren.
insert into pg_temp.v values ('manana', ((now() at time zone 'America/Costa_Rica')::date + 1)::text);

select pg_temp.como('ana');
insert into pg_temp.v select 'A', public.crear_negocio('Barbería Ana', 'salon', '88884444');
select pg_temp.como('beto');
insert into pg_temp.v select 'B', public.crear_negocio('Salón Beto', 'servicios');
reset role;
insert into pg_temp.v select 'slug', slug from public.negocios where id = pg_temp.g('A')::uuid;
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.g('A')::uuid, '00000000-0000-0000-0000-0000000000c4', 'empleado');

-- Servicios y horario ---------------------------------------------------------------------
select pg_temp.como('caro');
select throws_ok(format($$insert into public.servicios (negocio_id, nombre, minutos, precio) values (%L, 'X', 30, 1)$$, pg_temp.g('A')),
  '42501', null, 'una empleada no puede crear servicios ni cambiar precios');
select throws_ok(format($$insert into public.horarios (negocio_id, dia, abre, cierra) values (%L, 1, '08:00', '12:00')$$, pg_temp.g('A')),
  '42501', null, 'ni cambiar el horario');
select throws_ok(format($$select public.guardar_horario(%L, '[]')$$, pg_temp.g('A')), '42501', null, 'tampoco con la función de horario');
select pg_temp.como('ana');
select lives_ok(format($$select public.guardar_horario(%L, %L)$$, pg_temp.g('A'),
  (select jsonb_agg(jsonb_build_object('dia', d, 'abre', '09:00', 'cierra', '12:00')) from generate_series(0, 6) d)), 'la dueña guarda el horario de la semana');
insert into public.servicios (negocio_id, nombre, minutos, precio) values
  (pg_temp.g('A')::uuid, 'Corte', 30, 6000), (pg_temp.g('A')::uuid, 'Corte y barba', 60, 9000), (pg_temp.g('A')::uuid, 'Tinte', 90, 15000);
update public.servicios set activo = false where nombre = 'Tinte';
reset role;
insert into pg_temp.v select 'corte', id from public.servicios where nombre = 'Corte' and negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'barba', id from public.servicios where nombre = 'Corte y barba' and negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'tinte', id from public.servicios where nombre = 'Tinte' and negocio_id = pg_temp.g('A')::uuid;

-- Agenda pública ------------------------------------------------------------------------------
set local role anon;
select is((select jsonb_array_length(servicios) || ' servicios, ' || jsonb_array_length(horario) || ' tramos' from public.ver_agenda(pg_temp.g('slug'))),
  '2 servicios, 7 tramos', 'la agenda pública muestra los servicios activos y el horario');
select throws_ok($$select * from public.citas$$, '42501', null, 'sin sesión no se pueden leer citas');

insert into pg_temp.v select 'c1', public.reservar_cita_publica(pg_temp.g('slug'), pg_temp.g('barba')::uuid, pg_temp.g('manana')::date, '09:00',
  '  Luis  Mora ', '+506 8777-6666', true, 'Primera vez');
select is((select ocupado -> 0 ->> 'hora' from public.ver_agenda(pg_temp.g('slug'))), '09:00',
  'la cita aparece como ocupada');
select ok((select ocupado::text not like '%Luis%' and ocupado::text not like '%8777%' from public.ver_agenda(pg_temp.g('slug'))),
  'sin el nombre ni el teléfono de quien reservó');
select throws_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '09:30', 'Marta', '88887777', false)$$,
  pg_temp.g('slug'), pg_temp.g('corte'), pg_temp.g('manana')), 'P0001', 'Ese espacio ya no está libre. Elegí otra hora',
  'no se puede reservar encima de otra cita');
select lives_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '10:00', 'Marta', '88887777', false)$$,
  pg_temp.g('slug'), pg_temp.g('corte'), pg_temp.g('manana')), 'justo después, sí');
select throws_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '11:45', 'Pepe', '88886666', false)$$,
  pg_temp.g('slug'), pg_temp.g('corte'), pg_temp.g('manana')), 'P0001', 'Esa hora está fuera del horario del negocio',
  'un corte que terminaría después del cierre se rechaza');
select throws_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '10:30', 'Pepe', '88886666', false)$$,
  pg_temp.g('slug'), pg_temp.g('tinte'), pg_temp.g('manana')), 'P0001', null, 'un servicio inactivo no se puede reservar');
select throws_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '10:30', 'Pepe', '123', false)$$,
  pg_temp.g('slug'), pg_temp.g('corte'), pg_temp.g('manana')), 'P0001', null, 'el teléfono es obligatorio y de 8 dígitos');
select throws_ok(format($$select public.reservar_cita_publica(%L, %L, %L, '10:30', 'Pepe', '88886666', false)$$,
  pg_temp.g('slug'), pg_temp.g('corte'), (pg_temp.g('manana')::date - 2)::text), 'P0001', null, 'no se reserva en el pasado');
reset role;
select is((select nombre || ' · ' || telefono || ' · ' || estado || ' · ' || precio from public.citas where id = pg_temp.g('c1')::uuid),
  'Luis Mora · 87776666 · pendiente · 9000.00', 'la cita guarda nombre y teléfono limpios y el precio del servicio');

-- En la app ----------------------------------------------------------------------------------
select pg_temp.como('caro');
select throws_ok(format($$update public.citas set estado = 'cumplida' where id = %L$$, pg_temp.g('c1')), '42501', null,
  'nadie cambia el estado a mano, sin pasar por la caja');
select throws_ok(format($$insert into public.citas (negocio_id, nombre, telefono, fecha, hora, minutos, precio) values (%L, 'Rafa', '88885555', %L, '09:30', 30, 6000)$$,
  pg_temp.g('A'), pg_temp.g('manana')), '23P01', null, 'una cita anotada en la app tampoco puede cruzarse con otra');
select lives_ok(format($$select public.reprogramar_cita(%L, %L, '11:00')$$, pg_temp.g('c1'), pg_temp.g('manana')), 'una empleada reprograma una cita a un espacio libre');
select lives_ok(format($$select public.cambiar_estado_cita(%L, 'confirmada')$$, pg_temp.g('c1')), 'y la confirma');
select pg_temp.como('beto');
select throws_ok(format($$select public.cambiar_estado_cita(%L, 'cumplida')$$, pg_temp.g('c1')), 'P0001', null, 'Beto no puede tocar citas de Ana');
select pg_temp.como('caro');
select throws_ok(format($$select public.cambiar_estado_cita(%L, 'cumplida')$$, pg_temp.g('c1')), 'P0001', 'Esa cita todavía no ha llegado',
  'una cita de mañana no se puede marcar cumplida antes de tiempo');
reset role;
-- Llegó el día de la cita (se mueve a hoy, en la mañana, para la prueba).
update public.citas set fecha = (now() at time zone 'America/Costa_Rica')::date, hora = '00:00' where id = pg_temp.g('c1')::uuid;
select pg_temp.como('caro');
select lives_ok(format($$select public.cambiar_estado_cita(%L, 'cumplida')$$, pg_temp.g('c1')), 'el día de la cita, se marca cumplida');
select throws_ok(format($$select public.cambiar_estado_cita(%L, 'cancelada')$$, pg_temp.g('c1')), 'P0001', null, 'una cita cumplida ya no cambia');
select pg_temp.como('ana');
select is((select monto from public.movimientos_caja where origen = 'cita' and ref = pg_temp.g('c1')), 9000.00::numeric(14,2),
  'la venta de la cita entra a la caja');
select is((select c.nombre || ' · ' || c.acepta || ' · ' || count(v.*) from public.clientes c join public.visitas v on v.cliente_id = c.id
           where c.telefono = '87776666' group by c.id), 'Luis Mora · true · 1', 'el cliente queda con su visita y su permiso para promociones');

-- Tarjeta de sellos ---------------------------------------------------------------------------
reset role;
insert into pg_temp.v select 'cli', id from public.clientes where telefono = '87776666' and negocio_id = pg_temp.g('A')::uuid;
select pg_temp.como('ana');
select throws_ok(format($$select public.canjear_premio(%L)$$, pg_temp.g('cli')), 'P0001', null, 'con 1 sello no hay premio');
insert into public.visitas (negocio_id, cliente_id, ref, fecha, monto)
  select pg_temp.g('A')::uuid, pg_temp.g('cli')::uuid, 'prueba-' || i, current_date, 1000 from generate_series(1, 7) i;
select lives_ok(format($$select public.canjear_premio(%L)$$, pg_temp.g('cli')), 'con 8 sellos se canjea el premio');
select is((select sellos_usados from public.clientes where id = pg_temp.g('cli')::uuid), 8, 'y la tarjeta vuelve a empezar');

select * from finish();
rollback;
