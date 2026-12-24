-- Deep · piloto: panel interno de soporte
--
-- El equipo de Deep (tabla equipo_deep, se agrega a mano con SQL) entra a /soporte
-- solo con verificación en dos pasos (aal2). Ve el estado, el uso y los pagos de cada
-- negocio, pero sus datos (caja, clientes, pedidos…) solo si el dueño dio permiso, por
-- un tiempo, y todo queda en la bitácora del negocio.

create table public.equipo_deep (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  creado_en timestamptz not null default now()
);
alter table public.equipo_deep enable row level security;
revoke all on public.equipo_deep from anon, authenticated;

-- Miembro del equipo de Deep Y con el segundo paso verificado en esta sesión.
create function public.es_deep() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipo_deep where usuario_id = (select auth.uid()))
     and coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
$$;

create function public.soy_deep() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'miembro', exists (select 1 from public.equipo_deep where usuario_id = (select auth.uid())),
    'verificado', coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2')
$$;
revoke execute on function public.soy_deep() from public, anon;
grant execute on function public.soy_deep() to authenticated;

-- Permiso del dueño ----------------------------------------------------------------------
create table public.accesos_soporte (
  negocio_id uuid primary key references public.negocios (id) on delete cascade,
  hasta timestamptz not null,
  otorgado_por uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);
alter table public.accesos_soporte enable row level security;
revoke all on public.accesos_soporte from anon, authenticated;
grant select on public.accesos_soporte to authenticated;
create policy "el dueño ve el permiso de soporte" on public.accesos_soporte for select to authenticated using (public.es_dueno(negocio_id));

create function public.soporte_puede(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.es_deep() and exists (select 1 from public.accesos_soporte where negocio_id = n and hasta > now())
$$;

create function public.dar_acceso_soporte(p_negocio uuid, p_horas integer) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_hasta timestamptz := now() + make_interval(hours => least(greatest(p_horas, 1), 168));
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña da acceso a soporte' using errcode = '42501'; end if;
  insert into public.accesos_soporte (negocio_id, hasta, otorgado_por) values (p_negocio, v_hasta, (select auth.uid()))
  on conflict (negocio_id) do update set hasta = excluded.hasta, otorgado_por = excluded.otorgado_por, creado_en = now();
  perform public.anotar(p_negocio, 'acceso de soporte dado', jsonb_build_object('hasta', v_hasta));
  return v_hasta;
end;
$$;
revoke execute on function public.dar_acceso_soporte(uuid, integer) from public, anon;
grant execute on function public.dar_acceso_soporte(uuid, integer) to authenticated;

create function public.quitar_acceso_soporte(p_negocio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña quita el acceso' using errcode = '42501'; end if;
  delete from public.accesos_soporte where negocio_id = p_negocio;
  perform public.anotar(p_negocio, 'acceso de soporte quitado');
end;
$$;
revoke execute on function public.quitar_acceso_soporte(uuid) from public, anon;
grant execute on function public.quitar_acceso_soporte(uuid) to authenticated;

-- Con permiso vigente, soporte lee (nunca escribe) los datos del negocio.
do $$
declare
  t text;
begin
  foreach t in array array['productos', 'facturas', 'movimientos_caja', 'articulos', 'pedidos', 'clientes', 'visitas', 'cupones',
                           'servicios', 'horarios', 'citas', 'campanas', 'mensajes']
  loop
    execute format('create policy "soporte con permiso lee" on public.%I for select to authenticated using (public.soporte_puede(negocio_id))', t);
  end loop;
end;
$$;

-- Funciones del panel -----------------------------------------------------------------------
create function public._exigir_deep() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_deep() then raise exception 'Solo el equipo de Deep, con verificación en dos pasos' using errcode = '42501'; end if;
end;
$$;

-- Todos los negocios, con su membresía y cuánto usaron Deep en los últimos 7 días (solo conteos).
create function public.soporte_negocios()
returns table (id uuid, nombre text, tipo public.tipo_negocio, slug text, telefono text, estado public.estado_membresia, plan text,
               piloto_hasta date, proximo_cobro date, borrar_desde date, personas bigint, dias_activos bigint,
               movimientos bigint, pedidos bigint, citas bigint, facturas bigint, pago_en_revision boolean,
               acceso_hasta timestamptz, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public._exigir_deep();
  return query
  with uso as (
    select negocio_id, creado_en::date as dia, 'm' as k from public.movimientos_caja where creado_en > now() - interval '7 days'
    union all select negocio_id, creado_en::date, 'p' from public.pedidos where creado_en > now() - interval '7 days'
    union all select negocio_id, creado_en::date, 'c' from public.citas where creado_en > now() - interval '7 days'
    union all select negocio_id, creado_en::date, 'f' from public.facturas where creado_en > now() - interval '7 days'
  )
  select n.id, n.nombre, n.tipo, n.slug, n.telefono, n.estado, s.plan_id, n.piloto_hasta, s.proximo_cobro, s.borrar_desde,
    (select count(*) from public.miembros m where m.negocio_id = n.id),
    (select count(distinct u.dia) from uso u where u.negocio_id = n.id),
    (select count(*) from uso u where u.negocio_id = n.id and u.k = 'm'),
    (select count(*) from uso u where u.negocio_id = n.id and u.k = 'p'),
    (select count(*) from uso u where u.negocio_id = n.id and u.k = 'c'),
    (select count(*) from uso u where u.negocio_id = n.id and u.k = 'f'),
    exists (select 1 from public.pagos p where p.negocio_id = n.id and p.estado = 'reportado'),
    (select a.hasta from public.accesos_soporte a where a.negocio_id = n.id and a.hasta > now()),
    n.creado_en
  from public.negocios n left join public.suscripciones s on s.negocio_id = n.id
  order by n.creado_en desc;
end;
$$;

create function public.soporte_pagos_pendientes()
returns table (id uuid, negocio_id uuid, negocio text, slug text, monto numeric, referencia text, creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public._exigir_deep();
  return query select p.id, p.negocio_id, n.nombre, n.slug, p.monto, p.referencia, p.creado_en
    from public.pagos p join public.negocios n on n.id = p.negocio_id where p.estado = 'reportado' order by p.creado_en;
end;
$$;

create function public.soporte_negocio(p_negocio uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._exigir_deep();
  return jsonb_build_object(
    'equipo', (select coalesce(jsonb_agg(jsonb_build_object('nombre', coalesce(m.nombre, m.correo), 'correo', m.correo, 'rol', m.rol) order by m.creado_en), '[]')
               from public.miembros m where m.negocio_id = p_negocio),
    'pagos', (select coalesce(jsonb_agg(jsonb_build_object('monto', p.monto, 'metodo', p.metodo, 'estado', p.estado, 'referencia', p.referencia,
                                                           'hasta', p.periodo_hasta, 'creado', p.creado_en) order by p.creado_en desc), '[]')
              from public.pagos p where p.negocio_id = p_negocio),
    'bitacora', (select coalesce(jsonb_agg(jsonb_build_object('accion', e.accion, 'detalle', e.detalle, 'creado', e.creado_en) order by e.creado_en desc), '[]')
                 from (select * from public.eventos where negocio_id = p_negocio order by creado_en desc limit 40) e));
end;
$$;

create function public.soporte_aprobar_pago(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid;
begin
  perform public._exigir_deep();
  select negocio_id into v_negocio from public.pagos where id = p_pago;
  perform public._aprobar_pago(p_pago);
  insert into public.eventos (negocio_id, usuario_id, accion, detalle) values (v_negocio, (select auth.uid()), 'pago confirmado por Deep', jsonb_build_object('pago', p_pago));
end;
$$;

create function public.soporte_rechazar_pago(p_pago uuid, p_nota text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid;
begin
  perform public._exigir_deep();
  if char_length(btrim(coalesce(p_nota, ''))) < 3 then raise exception 'Escribí por qué se rechaza, para que el negocio lo vea' using errcode = 'P0001'; end if;
  select negocio_id into v_negocio from public.pagos where id = p_pago;
  perform public._rechazar_pago(p_pago, btrim(p_nota));
  insert into public.eventos (negocio_id, usuario_id, accion, detalle) values (v_negocio, (select auth.uid()), 'pago rechazado por Deep', jsonb_build_object('nota', btrim(p_nota)));
end;
$$;

-- Darle más días de prueba a un negocio (por ejemplo, si arrancó tarde).
create function public.soporte_extender_piloto(p_negocio uuid, p_dias integer) returns date
language plpgsql security definer set search_path = '' as $$
declare
  v_hasta date;
begin
  perform public._exigir_deep();
  if p_dias not between 1 and 90 then raise exception 'Entre 1 y 90 días' using errcode = 'P0001'; end if;
  update public.negocios set piloto_hasta = greatest(coalesce(piloto_hasta, current_date), (now() at time zone 'America/Costa_Rica')::date) + p_dias,
    estado = case when estado in ('piloto', 'atrasada', 'solo_lectura') then 'piloto'::public.estado_membresia else estado end
  where id = p_negocio returning piloto_hasta into v_hasta;
  update public.suscripciones set proximo_cobro = v_hasta, atrasada_desde = null, solo_lectura_desde = null where negocio_id = p_negocio
    and (select estado from public.negocios where id = p_negocio) = 'piloto';
  insert into public.eventos (negocio_id, usuario_id, accion, detalle) values (p_negocio, (select auth.uid()), 'piloto extendido por Deep', jsonb_build_object('hasta', v_hasta));
  return v_hasta;
end;
$$;

-- Borrar un negocio cancelado cuyos 30 días para exportar ya pasaron (los archivos se borran antes, desde el servidor).
create function public.soporte_borrar_negocio(p_negocio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._exigir_deep();
  if not exists (select 1 from public.negocios n join public.suscripciones s on s.negocio_id = n.id
                 where n.id = p_negocio and n.estado = 'cancelada' and s.borrar_desde <= (now() at time zone 'America/Costa_Rica')::date) then
    raise exception 'Solo se borran negocios cancelados que ya pasaron sus 30 días para exportar' using errcode = 'P0001';
  end if;
  delete from public.negocios where id = p_negocio;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array['public.soporte_negocios()', 'public.soporte_pagos_pendientes()', 'public.soporte_negocio(uuid)', 'public.soporte_aprobar_pago(uuid)',
                           'public.soporte_rechazar_pago(uuid, text)', 'public.soporte_extender_piloto(uuid, integer)', 'public.soporte_borrar_negocio(uuid)']
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke execute on function public._exigir_deep(), public.es_deep(), public.soporte_puede(uuid) from public, anon;

-- Al borrar un negocio se borran sus miembros en cascada: la bitácora no debe intentar
-- anotar en un negocio que ya no existe (eso impedía borrar negocios con equipo).
create or replace function public.anotar_equipo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'invitaciones' then
    if tg_op = 'INSERT' then
      perform public.anotar(new.negocio_id, 'invitacion_creada', jsonb_build_object('rol', new.rol, 'nombre', new.nombre));
    elsif new.revocada and not old.revocada then
      perform public.anotar(new.negocio_id, 'invitacion_revocada', jsonb_build_object('nombre', new.nombre));
    end if;
  elsif tg_op = 'DELETE' then
    if exists (select 1 from public.negocios where id = old.negocio_id) then
      perform public.anotar(old.negocio_id, 'miembro_quitado', jsonb_build_object('correo', old.correo, 'rol', old.rol));
    end if;
  elsif new.rol <> old.rol then
    perform public.anotar(new.negocio_id, 'rol_cambiado', jsonb_build_object('correo', new.correo, 'rol', new.rol));
  end if;
  return coalesce(new, old);
end;
$$;
