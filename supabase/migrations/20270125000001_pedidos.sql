-- Deep · semana 3: catálogo público y pedidos
--
-- Los clientes del negocio piden sin cuenta, desde un link o un QR. Nunca leen
-- tablas directamente: solo pasan por ver_catalogo() y crear_pedido_publico(),
-- que deciden qué se muestra y calculan los precios desde la base de datos.

-- Solo el dueño arma el catálogo (precios incluidos); el equipo lo ve.
drop policy "miembros agregan" on public.articulos;
drop policy "miembros editan" on public.articulos;
create policy "el dueño agrega artículos" on public.articulos
  for insert to authenticated with check (public.es_dueno(negocio_id));
create policy "el dueño edita artículos" on public.articulos
  for update to authenticated using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));

-- Lo que se descontó del inventario al aceptar el pedido, para devolverlo exacto si se cancela.
alter table public.pedidos add column consumo jsonb;

-- Catálogo público ---------------------------------------------------------------
create function public.ver_catalogo(p_slug text)
returns table (negocio text, tipo public.tipo_negocio, telefono text, abierto boolean, articulos jsonb)
language sql stable security definer set search_path = '' as $$
  select n.nombre, n.tipo, n.telefono,
    n.estado in ('piloto', 'activa', 'atrasada'),
    coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'nombre', a.nombre, 'descripcion', a.descripcion,
                                          'categoria', a.categoria, 'precio', a.precio) order by a.orden, a.nombre)
      from public.articulos a where a.negocio_id = n.id and a.activo
    ), '[]'::jsonb)
  from public.negocios n where n.slug = p_slug;
$$;
grant execute on function public.ver_catalogo(text) to anon, authenticated;

-- Pedido desde el catálogo público -----------------------------------------------------
-- p_lineas: [{articulo_id, cantidad}]. El precio y el nombre salen del catálogo.
create function public.crear_pedido_publico(
  p_slug text, p_nombre text, p_telefono text, p_acepta boolean, p_notas text, p_lineas jsonb
) returns table (id uuid, total numeric, lineas jsonb)
language plpgsql security definer set search_path = '' as $$
declare
  n public.negocios;
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_tel text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_notas text := btrim(coalesce(p_notas, ''));
  v_lineas jsonb;
  v_total numeric;
  v_pedidas int;
  v_id uuid;
begin
  select * into n from public.negocios where slug = p_slug;
  if not found or n.estado not in ('piloto', 'activa', 'atrasada') then
    raise exception 'Este negocio no está recibiendo pedidos en línea' using errcode = 'P0001';
  end if;
  if char_length(v_nombre) not between 1 and 80 then
    raise exception 'Escribí tu nombre' using errcode = 'P0001';
  end if;
  if v_tel <> '' and v_tel !~ '^[0-9]{8}$' then
    raise exception 'El teléfono debe tener 8 dígitos' using errcode = 'P0001';
  end if;
  if char_length(v_notas) > 300 then
    raise exception 'Las notas pueden tener hasta 300 letras' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) not between 1 and 30 then
    raise exception 'El pedido está vacío' using errcode = 'P0001';
  end if;
  -- Freno contra abusos: muchos pedidos nuevos sin atender en pocos minutos.
  if (select count(*) from public.pedidos p where p.negocio_id = n.id and p.estado = 'nuevo'
      and p.creado_en > now() - interval '10 minutes') >= 30 then
    raise exception 'El negocio tiene muchos pedidos en espera. Intentá en unos minutos' using errcode = 'P0001';
  end if;

  with pedidas as (
    select (x ->> 'articulo_id')::uuid as articulo_id, sum((x ->> 'cantidad')::int) as cantidad
    from jsonb_array_elements(p_lineas) x
    where (x ->> 'articulo_id') ~ '^[0-9a-f-]{36}$' and (x ->> 'cantidad') ~ '^[0-9]{1,3}$'
    group by 1
  )
  select jsonb_agg(jsonb_build_object('articuloId', a.id, 'nombre', a.nombre, 'cantidad', p.cantidad, 'precio', a.precio) order by a.orden, a.nombre),
         sum(p.cantidad * a.precio), count(*)
    into v_lineas, v_total, v_pedidas
  from pedidas p join public.articulos a on a.id = p.articulo_id and a.negocio_id = n.id and a.activo
  where p.cantidad between 1 and 50;

  if v_pedidas is null or v_pedidas = 0 or v_pedidas <> (select count(distinct x ->> 'articulo_id') from jsonb_array_elements(p_lineas) x) then
    raise exception 'Algún producto ya no está disponible. Revisá el pedido' using errcode = 'P0001';
  end if;

  insert into public.pedidos (negocio_id, fecha, hora, nombre, telefono, acepta, lineas, notas, total)
  values (n.id, (now() at time zone 'America/Costa_Rica')::date, (now() at time zone 'America/Costa_Rica')::time(0),
          v_nombre, nullif(v_tel, ''), coalesce(p_acepta, false) and v_tel <> '', v_lineas, v_notas, v_total)
  returning public.pedidos.id into v_id;

  return query select v_id, v_total, v_lineas;
end;
$$;
grant execute on function public.crear_pedido_publico(text, text, text, boolean, text, jsonb) to anon, authenticated;

-- Avanzar un pedido -----------------------------------------------------------------
-- Al aceptarlo (nuevo → preparando) se anota la venta, se descuenta del inventario
-- según la receta de cada artículo y, si dejó teléfono, se registra la visita del cliente.
create function public.avanzar_pedido(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  p public.pedidos;
  v_siguiente text;
  v_consumo jsonb := '{}'::jsonb;
  v_cliente uuid;
  r record;
begin
  select * into p from public.pedidos where id = p_id for update;
  if not found or not public.es_miembro(p.negocio_id) then
    raise exception 'No encontramos ese pedido' using errcode = 'P0001';
  end if;
  v_siguiente := case p.estado when 'nuevo' then 'preparando' when 'preparando' then 'listo' when 'listo' then 'entregado' end;
  if v_siguiente is null then
    raise exception 'Este pedido ya no se puede avanzar' using errcode = 'P0001';
  end if;

  if p.estado = 'nuevo' then
    insert into public.movimientos_caja (negocio_id, tipo, concepto, monto, fecha, origen, ref, creado_por)
    values (p.negocio_id, 'venta', left('Pedido de ' || p.nombre, 160), p.total, p.fecha, 'pedido', p.id::text, (select auth.uid()));

    -- Consumo total por producto, según la receta de cada artículo pedido.
    for r in
      select rec ->> 'producto' as clave, sum((rec ->> 'cantidad')::numeric * (l ->> 'cantidad')::numeric) as cantidad
      from jsonb_array_elements(p.lineas) l
      join public.articulos a on a.id = (l ->> 'articuloId')::uuid and a.negocio_id = p.negocio_id
      cross join jsonb_array_elements(a.receta) rec
      group by 1
    loop
      update public.productos set existencias = existencias - r.cantidad
      where negocio_id = p.negocio_id and clave = r.clave;
      if found then v_consumo := v_consumo || jsonb_build_object(r.clave, r.cantidad); end if;
    end loop;

    if p.telefono ~ '^[0-9]{8}$' then
      insert into public.clientes (negocio_id, nombre, telefono, acepta)
      values (p.negocio_id, p.nombre, p.telefono, p.acepta)
      on conflict (negocio_id, telefono) do update set acepta = public.clientes.acepta or excluded.acepta
      returning public.clientes.id into v_cliente;
      insert into public.visitas (negocio_id, cliente_id, ref, fecha, monto, detalle)
      values (p.negocio_id, v_cliente, 'pedido-' || p.id, p.fecha, p.total,
              (select string_agg((l ->> 'cantidad') || ' ' || (l ->> 'nombre'), ', ') from jsonb_array_elements(p.lineas) l));
    end if;
  end if;

  update public.pedidos set estado = v_siguiente, consumo = case when p.estado = 'nuevo' then v_consumo else consumo end
  where id = p.id;
  return v_siguiente;
end;
$$;
revoke execute on function public.avanzar_pedido(uuid) from public, anon;
grant execute on function public.avanzar_pedido(uuid) to authenticated;

-- Cancelar un pedido: si ya se había aceptado, se devuelve todo lo que hizo.
create function public.cancelar_pedido(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.pedidos;
  k text;
begin
  select * into p from public.pedidos where id = p_id for update;
  if not found or not public.es_miembro(p.negocio_id) then
    raise exception 'No encontramos ese pedido' using errcode = 'P0001';
  end if;
  if p.estado not in ('nuevo', 'preparando', 'listo') then
    raise exception 'Un pedido entregado o cancelado ya no se puede cancelar' using errcode = 'P0001';
  end if;
  if p.estado <> 'nuevo' then
    delete from public.movimientos_caja where negocio_id = p.negocio_id and origen = 'pedido' and ref = p.id::text;
    for k in select jsonb_object_keys(coalesce(p.consumo, '{}'::jsonb)) loop
      update public.productos set existencias = existencias + (p.consumo ->> k)::numeric
      where negocio_id = p.negocio_id and clave = k;
    end loop;
    delete from public.visitas where negocio_id = p.negocio_id and ref = 'pedido-' || p.id;
  end if;
  update public.pedidos set estado = 'cancelado' where id = p.id;
end;
$$;
revoke execute on function public.cancelar_pedido(uuid) from public, anon;
grant execute on function public.cancelar_pedido(uuid) to authenticated;
