-- Deep · piloto: mensajes automáticos por WhatsApp y marketing
--
-- Los mensajes salen del número de WhatsApp Business de Deep, con plantillas
-- aprobadas por Meta, en nombre de cada negocio. Cada negocio decide qué avisos
-- automáticos quiere; si no hay WhatsApp conectado, todo sigue funcionando con
-- el botón de "enviar por WhatsApp" desde el celular del negocio.

alter table public.negocios add column avisos jsonb not null default '{"recordatorios": false, "pedidos": false}'
  check (jsonb_typeof(avisos) = 'object');
grant update (avisos) on public.negocios to authenticated;

-- Cola de mensajes ----------------------------------------------------------------
create table public.mensajes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  tipo text not null check (tipo in ('recordatorio', 'campana', 'pedido', 'cobro')),
  ref text not null, -- cita, envío de campaña, pedido o cobro que lo originó: nunca se manda dos veces
  telefono text not null check (telefono ~ '^[0-9]{8}$'),
  plantilla text not null,
  parametros jsonb not null default '[]' check (jsonb_typeof(parametros) = 'array'),
  texto text not null, -- el mismo mensaje en palabras, para mostrarlo y para enviarlo a mano
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'entregado', 'leido', 'fallido')),
  proveedor_id text unique,
  error text,
  intentos integer not null default 0,
  enviar_en timestamptz not null default now(),
  enviado_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (negocio_id, tipo, ref)
);
create index mensajes_pendientes_idx on public.mensajes (enviar_en) where estado = 'pendiente';
alter table public.mensajes enable row level security;
revoke all on public.mensajes from anon, authenticated;
grant select on public.mensajes to authenticated;
create policy "el dueño ve sus mensajes" on public.mensajes for select to authenticated using (public.es_dueno(negocio_id));

-- Aviso al dueño cuando entra un pedido por el catálogo (si lo activó).
create function public.avisar_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n public.negocios;
begin
  if current_setting('deep.restaurando', true) = 'si' then return new; end if; -- un respaldo no avisa pedidos viejos
  select * into n from public.negocios where id = new.negocio_id;
  if n.telefono is not null and coalesce((n.avisos ->> 'pedidos')::boolean, false) then
    insert into public.mensajes (negocio_id, tipo, ref, telefono, plantilla, parametros, texto)
    values (n.id, 'pedido', new.id::text, n.telefono, 'aviso_pedido',
            jsonb_build_array(n.nombre, new.nombre, replace(to_char(new.total, 'FM999G999G999'), ',', ' ')),
            format('Nuevo pedido en %s: %s, por ₡%s. Abrí Deep → Pedidos para aceptarlo.', n.nombre, new.nombre, replace(to_char(new.total, 'FM999G999G999'), ',', ' ')))
    on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger pedidos_aviso after insert on public.pedidos for each row execute function public.avisar_pedido();

-- Campañas --------------------------------------------------------------------------
create table public.campanas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  publico text not null check (publico in ('todos', 'frecuente', 'nuevo', 'alejandose', 'dormido')),
  texto text not null check (char_length(texto) between 1 and 700),
  descuento integer check (descuento between 1 and 100),
  dias integer check (dias between 1 and 365),
  automatica boolean not null default false, -- se manda sola por el WhatsApp de Deep
  enviar_en date not null default (now() at time zone 'America/Costa_Rica')::date,
  creada_por uuid default auth.uid() references auth.users (id) on delete set null,
  creada_en timestamptz not null default now(),
  unique (id, negocio_id)
);
create table public.campana_envios (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  campana_id uuid not null,
  cliente_id uuid not null,
  mensaje text not null,
  cupon text,
  enviado_en date,
  unique (campana_id, cliente_id),
  foreign key (campana_id, negocio_id) references public.campanas (id, negocio_id) on delete cascade,
  foreign key (cliente_id, negocio_id) references public.clientes (id, negocio_id) on delete cascade
);
create index campana_envios_campana_idx on public.campana_envios (campana_id);

-- El marketing es cosa del dueño: el equipo no ve ni manda campañas.
alter table public.campanas enable row level security;
alter table public.campana_envios enable row level security;
revoke all on public.campanas, public.campana_envios from anon, authenticated;
grant select, delete on public.campanas, public.campana_envios to authenticated;
grant insert (negocio_id, nombre, publico, texto, descuento, dias, automatica, enviar_en) on public.campanas to authenticated;
grant insert (negocio_id, campana_id, cliente_id, mensaje, cupon) on public.campana_envios to authenticated;
grant update (enviado_en) on public.campana_envios to authenticated;
create policy "el dueño maneja sus campañas" on public.campanas for all to authenticated
  using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));
create policy "el dueño maneja los envíos" on public.campana_envios for all to authenticated
  using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));

-- Solo a clientes que aceptaron promociones, aunque la app se equivoque.
create function public.envio_con_permiso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('deep.restaurando', true) = 'si' then return new; end if; -- el historial se restaura tal cual
  if not exists (select 1 from public.clientes where id = new.cliente_id and negocio_id = new.negocio_id and acepta) then
    raise exception 'Ese cliente no aceptó recibir promociones' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger campana_envios_permiso before insert on public.campana_envios for each row execute function public.envio_con_permiso();

-- Cupones para muchos clientes de una vez (campañas). Reutiliza los vigentes del mismo motivo.
create function public.dar_cupones(p_clientes uuid[], p_motivo text, p_descuento integer, p_dias integer)
returns table (cliente_id uuid, codigo text, vence date)
language plpgsql security invoker set search_path = '' as $$
declare
  c uuid;
  k record;
begin
  foreach c in array p_clientes loop
    select * into k from public.dar_cupon(c, p_motivo, p_descuento, p_dias);
    cliente_id := c; codigo := k.codigo; vence := k.vence;
    return next;
  end loop;
end;
$$;
revoke execute on function public.dar_cupones(uuid[], text, integer, integer) from public, anon;
grant execute on function public.dar_cupones(uuid[], text, integer, integer) to authenticated;

-- Mandar una campaña por el WhatsApp de Deep: pasa sus envíos a la cola, una vez.
create function public.encolar_campana(p_campana uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  k public.campanas;
  v_n integer;
begin
  select * into k from public.campanas where id = p_campana;
  if not found or not public.es_dueno(k.negocio_id) then raise exception 'No encontramos esa campaña' using errcode = 'P0001'; end if;
  insert into public.mensajes (negocio_id, tipo, ref, telefono, plantilla, parametros, texto, enviar_en)
  select k.negocio_id, 'campana', e.id::text, c.telefono, 'promocion',
         jsonb_build_array(split_part(c.nombre, ' ', 1), (select nombre from public.negocios where id = k.negocio_id), e.mensaje),
         e.mensaje, greatest(now(), (k.enviar_en::timestamp + time '09:00') at time zone 'America/Costa_Rica')
  from public.campana_envios e join public.clientes c on c.id = e.cliente_id
  where e.campana_id = k.id and e.enviado_en is null and c.acepta
  on conflict do nothing;
  get diagnostics v_n = row_count;
  update public.campanas set automatica = true where id = k.id;
  return v_n;
end;
$$;
revoke execute on function public.encolar_campana(uuid) from public, anon;
grant execute on function public.encolar_campana(uuid) to authenticated;

-- Cuando un mensaje de campaña sale, el envío queda marcado.
create function public.marcar_envio() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo = 'campana' and new.estado in ('enviado', 'entregado', 'leido') and old.estado = 'pendiente' then
    update public.campana_envios set enviado_en = (now() at time zone 'America/Costa_Rica')::date where id = new.ref::uuid and enviado_en is null;
  end if;
  if new.tipo = 'recordatorio' and new.estado in ('enviado', 'entregado', 'leido') and old.estado = 'pendiente' then
    update public.citas set recordada = true where id = split_part(new.ref, '@', 1)::uuid;
  end if;
  return new;
end;
$$;
create trigger mensajes_enviados after update of estado on public.mensajes for each row execute function public.marcar_envio();

-- Respaldos: incluyen las campañas, y al restaurar no se disparan avisos.
create or replace function public._tablas_respaldo() returns text[] language sql immutable as $$
  select array['productos', 'facturas', 'movimientos_caja', 'articulos', 'pedidos', 'clientes', 'visitas', 'cupones',
               'campanas', 'campana_envios', 'servicios', 'horarios', 'citas']
$$;

create or replace function public._restaurar(p_negocio uuid, p_datos jsonb) returns integer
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
  perform set_config('deep.restaurando', 'si', true);

  foreach t in array public.array_reverse(public._tablas_respaldo()) loop
    execute format('delete from public.%I where negocio_id = $1', t) using p_negocio;
  end loop;

  foreach t in array public._tablas_respaldo() loop
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position),
           string_agg(case column_name
                        when 'negocio_id' then '$1'
                        -- Quien anotó algo y ya no tiene cuenta queda sin autor.
                        when 'creado_por' then '(select u.id from auth.users u where u.id = r.creado_por)'
                        when 'creada_por' then '(select u.id from auth.users u where u.id = r.creada_por)'
                        else 'r.' || quote_ident(column_name) end, ', ' order by ordinal_position)
      into v_cols, v_sel
    from information_schema.columns
    where table_schema = 'public' and table_name = t and is_generated = 'NEVER';
    execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $2) r', t, v_cols, v_sel, t)
      using p_negocio, coalesce(p_datos -> 'tablas' -> t, '[]');
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
  end loop;
  perform set_config('deep.restaurando', '', true);
  return v_total;
exception
  when unique_violation or foreign_key_violation or check_violation or not_null_violation or invalid_text_representation or exclusion_violation then
    raise exception 'El respaldo tiene datos que no calzan (%). No se cambió nada', sqlerrm using errcode = 'P0001';
end;
$$;
