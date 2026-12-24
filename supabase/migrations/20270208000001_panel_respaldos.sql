-- Deep · semana 5: panel del día, cupones y respaldos

-- Cupones ---------------------------------------------------------------------------
-- Si el cliente ya tiene uno vigente por el mismo motivo, se devuelve ese (no se duplica).
create function public.dar_cupon(p_cliente uuid, p_motivo text, p_descuento integer, p_dias integer default 15)
returns table (codigo text, descuento integer, vence date)
language plpgsql security invoker set search_path = '' as $$
declare
  c public.clientes;
  v_hoy date := (now() at time zone 'America/Costa_Rica')::date;
  v_prefijo text;
  v_codigo text;
begin
  select * into c from public.clientes where id = p_cliente;
  if not found then raise exception 'No encontramos ese cliente' using errcode = 'P0001'; end if;
  if p_descuento not between 1 and 100 or p_dias not between 1 and 365 then
    raise exception 'El descuento va de 1 a 100%% y la vigencia de 1 a 365 días' using errcode = 'P0001';
  end if;
  return query select k.codigo, k.descuento, k.vence from public.cupones k
    where k.cliente_id = c.id and k.motivo = btrim(p_motivo) and k.usado is null and k.vence >= v_hoy limit 1;
  if found then return; end if;

  v_prefijo := upper(left(regexp_replace(translate(lower(p_motivo), 'áéíóúüñ', 'aeiouun'), '[^a-z]', '', 'g') || 'cup', 3));
  loop
    -- Letras y números sin los que se confunden (0/O, 1/I).
    v_codigo := v_prefijo || (select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 4));
    begin
      insert into public.cupones (negocio_id, cliente_id, codigo, motivo, descuento, vence)
      values (c.negocio_id, c.id, v_codigo, btrim(p_motivo), p_descuento, v_hoy + p_dias);
      exit;
    exception when unique_violation then
      -- código repetido: se prueba otro
    end;
  end loop;
  return query select v_codigo, p_descuento, v_hoy + p_dias;
end;
$$;
revoke execute on function public.dar_cupon(uuid, text, integer, integer) from public, anon;
grant execute on function public.dar_cupon(uuid, text, integer, integer) to authenticated;

create function public.usar_cupon(p_negocio uuid, p_codigo text)
returns table (cliente text, descuento integer, motivo text)
language plpgsql security invoker set search_path = '' as $$
declare
  k public.cupones;
  v_hoy date := (now() at time zone 'America/Costa_Rica')::date;
begin
  select * into k from public.cupones where negocio_id = p_negocio and codigo = upper(btrim(p_codigo)) for update;
  if not found then raise exception 'Ese cupón no existe' using errcode = 'P0001'; end if;
  if k.usado is not null then raise exception 'Ese cupón ya se usó el %', to_char(k.usado, 'DD/MM/YYYY') using errcode = 'P0001'; end if;
  if k.vence < v_hoy then raise exception 'Ese cupón venció el %', to_char(k.vence, 'DD/MM/YYYY') using errcode = 'P0001'; end if;
  update public.cupones set usado = v_hoy where id = k.id;
  return query select c.nombre, k.descuento, k.motivo from public.clientes c where c.id = k.cliente_id;
end;
$$;
revoke execute on function public.usar_cupon(uuid, text) from public, anon;
grant execute on function public.usar_cupon(uuid, text) to authenticated;

-- Respaldos -------------------------------------------------------------------------
-- Una copia completa de los datos del negocio en JSON. Se guarda una por día (las
-- últimas 14) y una antes de cada restauración. Los archivos de facturas no van en el
-- respaldo: siguen en su espacio de almacenamiento.
create table public.respaldos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  motivo text not null check (motivo in ('diario', 'manual', 'antes de restaurar')),
  filas integer not null,
  datos jsonb not null,
  creado_en timestamptz not null default now()
);
create index respaldos_negocio_idx on public.respaldos (negocio_id, creado_en desc);
alter table public.respaldos enable row level security;
revoke all on public.respaldos from anon, authenticated;
grant select (id, negocio_id, motivo, filas, creado_en) on public.respaldos to authenticated;
create policy "el dueño ve sus respaldos" on public.respaldos for select to authenticated using (public.es_dueno(negocio_id));

create function public.array_reverse(a anyarray) returns anyarray language sql immutable as $$
  select array_agg(a[i] order by i desc) from generate_subscripts(a, 1) i
$$;

-- Orden de las tablas: primero las que no dependen de otras.
create function public._tablas_respaldo() returns text[] language sql immutable as $$
  select array['productos', 'facturas', 'movimientos_caja', 'articulos', 'pedidos', 'clientes', 'visitas', 'cupones', 'servicios', 'horarios', 'citas']
$$;

create function public._respaldo(p_negocio uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  v_filas jsonb;
  v_tablas jsonb := '{}';
begin
  foreach t in array public._tablas_respaldo() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''negocio_id'' - ''inicio'' - ''fin''), ''[]'') from public.%I x where negocio_id = $1', t)
      into v_filas using p_negocio;
    v_tablas := v_tablas || jsonb_build_object(t, v_filas);
  end loop;
  return jsonb_build_object(
    'formato', 'deep-respaldo', 'version', 1, 'creado', now(),
    'negocio', (select jsonb_build_object('id', id, 'nombre', nombre, 'tipo', tipo) from public.negocios where id = p_negocio),
    'tablas', v_tablas);
end;
$$;
revoke execute on function public._respaldo(uuid) from public, anon, authenticated;

create function public._guardar_respaldo(p_negocio uuid, p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_datos jsonb := public._respaldo(p_negocio);
  v_id uuid;
begin
  insert into public.respaldos (negocio_id, motivo, filas, datos)
  values (p_negocio, p_motivo, (select coalesce(sum(jsonb_array_length(v)), 0) from jsonb_each(v_datos -> 'tablas') as e(k, v)), v_datos)
  returning id into v_id;
  -- Se guardan los últimos 14 respaldos diarios y los 5 últimos de los demás.
  delete from public.respaldos where negocio_id = p_negocio and id in (
    select id from (select id, row_number() over (partition by motivo = 'diario' order by creado_en desc) n, motivo from public.respaldos where negocio_id = p_negocio) r
    where (r.motivo = 'diario' and r.n > 14) or (r.motivo <> 'diario' and r.n > 5));
  return v_id;
end;
$$;
revoke execute on function public._guardar_respaldo(uuid, text) from public, anon, authenticated;

create function public.exportar_respaldo(p_negocio uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña descarga respaldos' using errcode = '42501'; end if;
  perform public.anotar(p_negocio, 'respaldo descargado');
  return public._respaldo(p_negocio);
end;
$$;
revoke execute on function public.exportar_respaldo(uuid) from public, anon;
grant execute on function public.exportar_respaldo(uuid) to authenticated;

create function public.guardar_respaldo(p_negocio uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña guarda respaldos' using errcode = '42501'; end if;
  return public._guardar_respaldo(p_negocio, 'manual');
end;
$$;
revoke execute on function public.guardar_respaldo(uuid) from public, anon;
grant execute on function public.guardar_respaldo(uuid) to authenticated;

-- Restaurar: reemplaza todos los datos del negocio por los del respaldo, todo o nada.
-- Antes guarda una copia de lo que había, para poder deshacerlo.
create function public._restaurar(p_negocio uuid, p_datos jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  v_cols text;
  v_sel text;
  v_n integer;
  v_total integer := 0;
begin
  if p_datos ->> 'formato' is distinct from 'deep-respaldo' or (p_datos ->> 'version')::int is distinct from 1
     or jsonb_typeof(p_datos -> 'tablas') is distinct from 'object' then
    raise exception 'Ese archivo no es un respaldo de Deep' using errcode = 'P0001';
  end if;
  foreach t in array public._tablas_respaldo() loop
    if jsonb_typeof(coalesce(p_datos -> 'tablas' -> t, '[]')) <> 'array' then
      raise exception 'El respaldo está dañado (%)', t using errcode = 'P0001';
    end if;
  end loop;

  perform public._guardar_respaldo(p_negocio, 'antes de restaurar');

  foreach t in array public.array_reverse(public._tablas_respaldo()) loop
    execute format('delete from public.%I where negocio_id = $1', t) using p_negocio;
  end loop;

  foreach t in array public._tablas_respaldo() loop
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position),
           string_agg(case column_name
                        when 'negocio_id' then '$1'
                        -- Quien anotó algo y ya no tiene cuenta queda sin autor.
                        when 'creado_por' then '(select u.id from auth.users u where u.id = r.creado_por)'
                        else 'r.' || quote_ident(column_name) end, ', ' order by ordinal_position)
      into v_cols, v_sel
    from information_schema.columns
    where table_schema = 'public' and table_name = t and is_generated = 'NEVER';
    execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $2) r', t, v_cols, v_sel, t)
      using p_negocio, coalesce(p_datos -> 'tablas' -> t, '[]');
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
  end loop;
  return v_total;
exception
  when unique_violation or foreign_key_violation or check_violation or not_null_violation or invalid_text_representation or exclusion_violation then
    raise exception 'El respaldo tiene datos que no calzan (%). No se cambió nada', sqlerrm using errcode = 'P0001';
end;
$$;
revoke execute on function public._restaurar(uuid, jsonb) from public, anon, authenticated;

create function public.restaurar_respaldo(p_negocio uuid, p_datos jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_n integer;
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña restaura respaldos' using errcode = '42501'; end if;
  v_n := public._restaurar(p_negocio, p_datos);
  perform public.anotar(p_negocio, 'respaldo restaurado', jsonb_build_object('filas', v_n, 'del', p_datos ->> 'creado'));
  return v_n;
end;
$$;
revoke execute on function public.restaurar_respaldo(uuid, jsonb) from public, anon;
grant execute on function public.restaurar_respaldo(uuid, jsonb) to authenticated;

create function public.restaurar_guardado(p_respaldo uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r public.respaldos;
begin
  select * into r from public.respaldos where id = p_respaldo;
  if not found or not public.es_dueno(r.negocio_id) then raise exception 'No encontramos ese respaldo' using errcode = 'P0001'; end if;
  return public.restaurar_respaldo(r.negocio_id, r.datos);
end;
$$;
revoke execute on function public.restaurar_guardado(uuid) from public, anon;
grant execute on function public.restaurar_guardado(uuid) to authenticated;

-- Tarea diaria (la llama el servidor con la clave de servicio): un respaldo por negocio activo.
create function public.respaldos_diarios() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n record;
  v_total integer := 0;
begin
  for n in select id from public.negocios where estado <> 'cancelada' loop
    perform public._guardar_respaldo(n.id, 'diario');
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;
revoke execute on function public.respaldos_diarios() from public, anon, authenticated;
grant execute on function public.respaldos_diarios() to service_role;
