-- Pruebas de la semana 3: catálogo público y pedidos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);
-- Prueba aislada de otros datos: dentro de la transacción (que se deshace al final) no hay otros negocios.
delete from public.negocios;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a3', 'ana3@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b3', 'beto3@pruebas.deep.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c3', 'caro3@pruebas.deep.test', 'authenticated', 'authenticated');

create function pg_temp.como(quien text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', case quien when 'ana' then '00000000-0000-0000-0000-0000000000a3'
                      when 'beto' then '00000000-0000-0000-0000-0000000000b3'
                      else '00000000-0000-0000-0000-0000000000c3' end,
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
insert into pg_temp.v select 'A', public.crear_negocio('Soda Ana', 'soda', '88881111');
select pg_temp.como('beto');
insert into pg_temp.v select 'B', public.crear_negocio('Pulpería Beto', 'pulperia');
reset role;
insert into pg_temp.v select 'slug', slug from public.negocios where id = pg_temp.g('A')::uuid;
insert into public.miembros (negocio_id, usuario_id, rol) values (pg_temp.g('A')::uuid, '00000000-0000-0000-0000-0000000000c3', 'empleado');

-- Catálogo -----------------------------------------------------------------------------
select pg_temp.como('caro');
select throws_ok(format($$insert into public.articulos (negocio_id, nombre, precio) values (%L, 'X', 1)$$, pg_temp.g('A')),
  '42501', null, 'una empleada no puede agregar artículos ni cambiar precios');
select pg_temp.como('ana');
insert into public.productos (negocio_id, clave, nombre, unidad, existencias) values
  (pg_temp.g('A')::uuid, 'carne molida|kg', 'Carne molida', 'kg', 5),
  (pg_temp.g('A')::uuid, 'pan hamburguesa|unid', 'Pan', 'unid', 40);
insert into public.articulos (negocio_id, nombre, categoria, precio, receta, orden) values
  (pg_temp.g('A')::uuid, 'Hamburguesa', 'Comidas', 4000, '[{"producto":"carne molida|kg","cantidad":0.15},{"producto":"pan hamburguesa|unid","cantidad":1}]', 1),
  (pg_temp.g('A')::uuid, 'Refresco natural', 'Bebidas', 1200, '[]', 2),
  (pg_temp.g('A')::uuid, 'Plato de temporada', 'Comidas', 5000, '[]', 3);
update public.articulos set activo = false where nombre = 'Plato de temporada';
reset role;
insert into pg_temp.v select 'hamb', id from public.articulos where nombre = 'Hamburguesa' and negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'refr', id from public.articulos where nombre = 'Refresco natural' and negocio_id = pg_temp.g('A')::uuid;
insert into pg_temp.v select 'temp', id from public.articulos where nombre = 'Plato de temporada' and negocio_id = pg_temp.g('A')::uuid;

set local role anon;
select is((select jsonb_array_length(articulos) from public.ver_catalogo(pg_temp.g('slug'))), 2,
  'el catálogo público muestra solo los artículos activos');
select is((select negocio || ' · ' || telefono from public.ver_catalogo(pg_temp.g('slug'))), 'Soda Ana · 88881111',
  'con el nombre y el WhatsApp del negocio');
select is((select count(*)::int from public.ver_catalogo('no-existe')), 0, 'un link equivocado no muestra nada');
select throws_ok($$select * from public.pedidos$$, '42501', null, 'sin sesión no se pueden leer pedidos');

-- Pedido público -------------------------------------------------------------------------
insert into pg_temp.v select 'p1', id from public.crear_pedido_publico(pg_temp.g('slug'), '  Luis   Mora ', '8777-6666', true, 'Sin cebolla',
  jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('hamb'), 'cantidad', 2, 'precio', 1),
                    jsonb_build_object('articulo_id', pg_temp.g('refr'), 'cantidad', 1)));
reset role;
select is((select total from public.pedidos where id = pg_temp.g('p1')::uuid), 9200.00::numeric(14,2),
  'el total sale de los precios del catálogo, no de lo que mande el navegador');
select is((select nombre || ' · ' || telefono || ' · ' || estado from public.pedidos where id = pg_temp.g('p1')::uuid), 'Luis Mora · 87776666 · nuevo',
  'el pedido entra como nuevo, con nombre y teléfono limpios');

set local role anon;
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'Ana', '', false, '', %L)$$, pg_temp.g('slug'),
  jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('temp'), 'cantidad', 1))), 'P0001', null,
  'no se puede pedir un artículo que no está activo');
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'Ana', '123', false, '', %L)$$, pg_temp.g('slug'),
  jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('refr'), 'cantidad', 1))), 'P0001', null,
  'un teléfono que no tiene 8 dígitos se rechaza');
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'Ana', '', false, '', '[]')$$, pg_temp.g('slug')), 'P0001', null,
  'un pedido vacío se rechaza');
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'Ana', '', false, '', %L)$$, pg_temp.g('slug'),
  jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('refr'), 'cantidad', 500))), 'P0001', null,
  'no se pueden pedir cantidades absurdas');
reset role;

-- Aceptar el pedido ------------------------------------------------------------------------
select pg_temp.como('beto');
select throws_ok(format($$select public.avanzar_pedido(%L)$$, pg_temp.g('p1')), 'P0001', null, 'Beto no puede tocar pedidos de Ana');
select pg_temp.como('caro');
select is(public.avanzar_pedido(pg_temp.g('p1')::uuid), 'preparando', 'una empleada acepta el pedido');
select pg_temp.como('ana');
select is((select monto from public.movimientos_caja where origen = 'pedido' and ref = pg_temp.g('p1')), 9200.00::numeric(14,2),
  'al aceptarlo, la venta entra a la caja');
select is((select existencias from public.productos where clave = 'carne molida|kg' and negocio_id = pg_temp.g('A')::uuid), 4.700::numeric(14,3),
  'y se descuenta del inventario según la receta (2 × 0,15 kg de carne)');
select is((select existencias from public.productos where clave = 'pan hamburguesa|unid' and negocio_id = pg_temp.g('A')::uuid), 38.000::numeric(14,3),
  'y 2 panes');
select is((select c.nombre || ' · ' || c.acepta || ' · ' || v.monto from public.clientes c join public.visitas v on v.cliente_id = c.id where c.telefono = '87776666'),
  'Luis Mora · true · 9200.00', 'el cliente queda registrado con su visita y su permiso para promociones');
select is(public.avanzar_pedido(pg_temp.g('p1')::uuid), 'listo', 'luego pasa a listo');

-- Cancelar devuelve todo -------------------------------------------------------------------
select lives_ok(format($$select public.cancelar_pedido(%L)$$, pg_temp.g('p1')), 'se cancela un pedido ya aceptado');
select is((select count(*)::int from public.movimientos_caja where origen = 'pedido' and ref = pg_temp.g('p1')), 0,
  'la venta sale de la caja');
select is((select existencias from public.productos where clave = 'carne molida|kg' and negocio_id = pg_temp.g('A')::uuid), 5.000::numeric(14,3),
  'el inventario vuelve a como estaba');
select is((select count(*)::int from public.visitas where ref = 'pedido-' || pg_temp.g('p1')), 0, 'y la visita se borra');
select throws_ok(format($$select public.avanzar_pedido(%L)$$, pg_temp.g('p1')), 'P0001', null, 'un pedido cancelado ya no avanza');

-- Negocio sin membresía activa ---------------------------------------------------------------
reset role;
update public.negocios set estado = 'cancelada' where id = pg_temp.g('A')::uuid;
set local role anon;
select throws_ok(format($$select * from public.crear_pedido_publico(%L, 'Ana', '', false, '', %L)$$, pg_temp.g('slug'),
  jsonb_build_array(jsonb_build_object('articulo_id', pg_temp.g('refr'), 'cantidad', 1))), 'P0001', null,
  'un negocio con la membresía cancelada no recibe pedidos');
reset role;

select * from finish();
rollback;
