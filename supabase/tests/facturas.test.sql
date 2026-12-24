-- Pruebas de la semana 2: registrar facturas y permisos de sus archivos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a2', 'ana2@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b2', 'beto2@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c2', 'caro2@pruebas.deep.test', 'authenticated', 'authenticated');

create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a2'
                      when 'beto' then '00000000-0000-0000-0000-0000000000b2'
                      else '00000000-0000-0000-0000-0000000000c2' end,
    'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
grant execute on function pg_temp.como(text) to authenticated;
create table pg_temp.ids (nombre text primary key, id uuid);
grant all on pg_temp.ids to authenticated;

select pg_temp.como('ana');
insert into pg_temp.ids select 'A', public.crear_negocio('Soda Ana', 'soda');
select pg_temp.como('beto');
insert into pg_temp.ids select 'B', public.crear_negocio('Pulpería Beto', 'pulperia');
reset role;
insert into public.miembros (negocio_id, usuario_id, rol) select id, '00000000-0000-0000-0000-0000000000c2', 'empleado' from pg_temp.ids where nombre = 'A';

create function pg_temp.a() returns uuid language sql as $$ select id from pg_temp.ids where nombre = 'A' $$;
grant execute on function pg_temp.a() to authenticated;

-- Registrar facturas ---------------------------------------------------------------
select pg_temp.como('ana');
select lives_ok(format($$select public.registrar_factura(%L,
  '{"proveedor":"Distribuidora El Valle","numero":"00100001010000012345","fecha":"2026-12-18","moneda":"CRC","total":85850,"lineas":[]}',
  '[{"clave":"tomate|kg","nombre":"Tomate","unidad":"kg","cantidad":4,"costo":1350},{"clave":"pan hamburguesa x 8|paquete","nombre":"Pan hamburguesa x 8","unidad":"paquete","cantidad":6,"costo":1950}]',
  %L, 'manual', true)$$, pg_temp.a(), pg_temp.a() || '/factura-1.jpg'), 'la dueña registra una factura');
select is((select count(*)::int from public.productos where negocio_id = pg_temp.a()), 2, 'cada línea crea su producto');
select is((select monto from public.movimientos_caja where negocio_id = pg_temp.a() and origen = 'factura'), 85850.00::numeric(14,2),
  'el total entra a la caja como gasto');
select is((select categoria from public.movimientos_caja where negocio_id = pg_temp.a() and origen = 'factura'), 'Insumos y mercadería',
  'con la categoría de insumos');
select is((select concepto from public.movimientos_caja where negocio_id = pg_temp.a() and origen = 'factura'), 'Factura 012345 de Distribuidora El Valle',
  'y un concepto que se entiende');

select lives_ok(format($$select public.registrar_factura(%L, '{"proveedor":"Verdulería Don Beto","fecha":"2026-12-20","total":4200}',
  '[{"clave":"tomate|kg","nombre":"TOMATE","unidad":"kg","cantidad":3,"costo":1400}]', null, 'manual', false)$$, pg_temp.a()),
  'una segunda factura del mismo producto');
select is((select existencias from public.productos where negocio_id = pg_temp.a() and clave = 'tomate|kg'), 7.000::numeric(14,3),
  'las existencias se suman (4 + 3 kg)');
select is((select ultimo_costo || ' · ' || proveedor from public.productos where negocio_id = pg_temp.a() and clave = 'tomate|kg'),
  '1400.00 · Verdulería Don Beto', 'el costo y el proveedor quedan los de la última compra');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.a()), 1, 'sin marcar la caja, no se anota gasto');

select lives_ok(format($$select public.registrar_factura(%L, '{"proveedor":"Importadora","moneda":"USD","total":120}',
  '[{"clave":"freidora|unid","nombre":"Freidora","unidad":"unid","cantidad":1,"costo":120}]', null, 'manual', true)$$, pg_temp.a()),
  'una factura en dólares');
select is((select count(*)::int from public.movimientos_caja where negocio_id = pg_temp.a()), 1, 'una factura en dólares no entra a la caja en colones');

select throws_ok(format($$select public.registrar_factura(%L, '{}', '[]', %L, 'manual', false)$$, pg_temp.a(),
  (select id from pg_temp.ids where nombre = 'B') || '/x.jpg'), '22023', null, 'no se puede adjuntar un archivo guardado en otro negocio');

-- Empleada y otro negocio ------------------------------------------------------------
select pg_temp.como('caro');
select lives_ok(format($$select public.registrar_factura(%L, '{"proveedor":"Panadería","total":9000}',
  '[{"clave":"pan cuadrado|unid","nombre":"Pan cuadrado","unidad":"unid","cantidad":5,"costo":1800}]', null, 'manual', true)$$, pg_temp.a()),
  'una empleada también registra facturas');
select is((select count(*)::int from public.movimientos_caja), 1, 'y en la caja ve solo el gasto que ella anotó');

select pg_temp.como('beto');
select throws_ok(format($$select public.registrar_factura(%L, '{}', '[]', null, 'manual', false)$$, pg_temp.a()),
  '42501', null, 'Beto no puede registrar facturas en el negocio de Ana');

-- Archivos ---------------------------------------------------------------------------
select pg_temp.como('ana');
insert into storage.objects (bucket_id, name, owner_id) values ('facturas', pg_temp.a() || '/factura-1.jpg', '00000000-0000-0000-0000-0000000000a2');
select pg_temp.como('beto');
select is((select count(*)::int from storage.objects where bucket_id = 'facturas' and name like pg_temp.a() || '/%'), 0,
  'Beto no ve los archivos del negocio de Ana');
reset role;

select * from finish();
rollback;
