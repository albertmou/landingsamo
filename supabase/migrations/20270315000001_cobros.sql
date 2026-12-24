-- Deep · piloto: cobros y membresías
--
-- Estados (negocios.estado): piloto (3 meses gratis) → activa (pago al día) →
-- atrasada (cobro vencido, hasta 7 días, con aviso diario) → solo_lectura (ver y
-- exportar, nada nuevo; 30 días) → cancelada (exportar por 30 días y luego se borra).
-- Solo Deep cambia el estado: con pagos aprobados y con la tarea diaria.

-- Planes: precios, módulos y límites viven aquí; cambiarlos no requiere programar.
create table public.planes (
  id text primary key,
  nombre text not null,
  precio numeric(14, 2) not null check (precio >= 0),
  modulos text[] not null,
  usuarios integer not null check (usuarios >= 1),
  descripcion text not null default '',
  activo boolean not null default true,
  orden integer not null default 0
);
insert into public.planes (id, nombre, precio, modulos, usuarios, descripcion, orden) values
  ('esencial', 'Esencial', 15000, array['pedidos', 'catalogo', 'caja', 'clientes'], 1, 'Para ordenar pedidos y ventas.', 1),
  ('negocio', 'Negocio', 29000, array['pedidos', 'catalogo', 'caja', 'clientes', 'inventario', 'agenda', 'marketing'], 3, 'Para manejar todo el negocio desde un solo lugar.', 2);
alter table public.planes enable row level security;
revoke all on public.planes from anon, authenticated;
grant select on public.planes to anon, authenticated;
create policy "los planes son públicos" on public.planes for select to anon, authenticated using (activo);

create table public.suscripciones (
  negocio_id uuid primary key references public.negocios (id) on delete cascade,
  plan_id text not null default 'negocio' references public.planes (id),
  metodo text not null default 'sinpe' check (metodo in ('sinpe', 'tarjeta')),
  proximo_cobro date,
  atrasada_desde date,
  solo_lectura_desde date,
  cancelada_en date,
  borrar_desde date,
  proveedor_id text, -- id del cliente o la suscripción en la pasarela
  actualizada timestamptz not null default now()
);
alter table public.suscripciones enable row level security;
revoke all on public.suscripciones from anon, authenticated;
grant select on public.suscripciones to authenticated;
create policy "miembros ven la suscripción" on public.suscripciones for select to authenticated using (public.es_miembro(negocio_id));

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  plan_id text not null references public.planes (id),
  monto numeric(14, 2) not null check (monto > 0),
  metodo text not null check (metodo in ('sinpe', 'tarjeta', 'transferencia')),
  estado text not null default 'reportado' check (estado in ('reportado', 'aprobado', 'rechazado')),
  referencia text not null check (char_length(referencia) between 3 and 80), -- comprobante SINPE o id de la pasarela
  periodo_hasta date,
  nota text,
  evento_id text unique, -- aviso de la pasarela ya procesado: nunca se cobra ni se aprueba dos veces
  comprobante_electronico text, -- clave de la factura electrónica de Hacienda, cuando se emita
  reportado_por uuid default auth.uid() references auth.users (id) on delete set null,
  revisado_en timestamptz,
  creado_en timestamptz not null default now()
);
create index pagos_negocio_idx on public.pagos (negocio_id, creado_en desc);
alter table public.pagos enable row level security;
revoke all on public.pagos from anon, authenticated;
grant select on public.pagos to authenticated;
create policy "el dueño ve sus pagos" on public.pagos for select to authenticated using (public.es_dueno(negocio_id));

-- Cada negocio nuevo nace con su suscripción (plan Negocio, que es lo que prueba en el piloto).
create function public.crear_suscripcion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.suscripciones (negocio_id, proximo_cobro) values (new.id, new.piloto_hasta) on conflict do nothing;
  return new;
end;
$$;
create trigger negocios_suscripcion after insert on public.negocios for each row execute function public.crear_suscripcion();
insert into public.suscripciones (negocio_id, proximo_cobro) select id, piloto_hasta from public.negocios on conflict do nothing;

-- Solo lectura ------------------------------------------------------------------------
create function public.negocio_escribible(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select estado in ('piloto', 'activa', 'atrasada') from public.negocios where id = n), false)
$$;

create function public.exigir_escritura() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_estado public.estado_membresia;
begin
  select estado into v_estado from public.negocios where id = new.negocio_id;
  if v_estado in ('solo_lectura', 'cancelada') then
    raise exception 'Tu membresía está en %: podés ver y exportar tus datos, pero no anotar nada nuevo. Pagá en Membresía para seguir.',
      case v_estado when 'solo_lectura' then 'solo lectura' else 'cancelada' end using errcode = 'P0001';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['productos', 'facturas', 'movimientos_caja', 'articulos', 'pedidos', 'clientes', 'visitas', 'cupones',
                           'campanas', 'campana_envios', 'servicios', 'horarios', 'citas', 'invitaciones']
  loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.exigir_escritura()', t || '_escritura', t);
  end loop;
end;
$$;

-- Límite de personas del plan (después del piloto): al aceptar una invitación.
create or replace function public.limite_equipo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_limite integer;
begin
  select case when n.estado = 'piloto' then null else p.usuarios end into v_limite
  from public.negocios n join public.suscripciones s on s.negocio_id = n.id join public.planes p on p.id = s.plan_id
  where n.id = new.negocio_id;
  if v_limite is not null and (select count(*) from public.miembros where negocio_id = new.negocio_id) >= v_limite then
    raise exception 'El plan de este negocio permite hasta % persona(s). La persona dueña puede cambiar de plan en Membresía.', v_limite using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger miembros_limite before insert on public.miembros for each row execute function public.limite_equipo();

-- Acciones del dueño ------------------------------------------------------------------
create function public.elegir_plan(p_negocio uuid, p_plan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña cambia el plan' using errcode = '42501'; end if;
  if not exists (select 1 from public.planes where id = p_plan and activo) then raise exception 'Ese plan no existe' using errcode = 'P0001'; end if;
  if (select count(*) from public.miembros where negocio_id = p_negocio) > (select usuarios from public.planes where id = p_plan) then
    raise exception 'Ese plan permite menos personas de las que hay en tu equipo. Quitá a alguien primero' using errcode = 'P0001';
  end if;
  update public.suscripciones set plan_id = p_plan, actualizada = now() where negocio_id = p_negocio;
  perform public.anotar(p_negocio, 'plan elegido', jsonb_build_object('plan', p_plan));
end;
$$;
revoke execute on function public.elegir_plan(uuid, text) from public, anon;
grant execute on function public.elegir_plan(uuid, text) to authenticated;

create function public.reportar_pago(p_negocio uuid, p_referencia text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  s public.suscripciones;
  v_id uuid;
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña reporta pagos' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_referencia, ''))) < 3 then raise exception 'Escribí el número de comprobante del SINPE' using errcode = 'P0001'; end if;
  if exists (select 1 from public.pagos where negocio_id = p_negocio and estado = 'reportado') then
    raise exception 'Ya hay un pago en revisión. Deep lo confirma en menos de un día hábil' using errcode = 'P0001';
  end if;
  select * into s from public.suscripciones where negocio_id = p_negocio;
  insert into public.pagos (negocio_id, plan_id, monto, metodo, referencia)
  values (p_negocio, s.plan_id, (select precio from public.planes where id = s.plan_id), 'sinpe', btrim(p_referencia))
  returning id into v_id;
  perform public.anotar(p_negocio, 'pago reportado', jsonb_build_object('referencia', btrim(p_referencia)));
  return v_id;
end;
$$;
revoke execute on function public.reportar_pago(uuid, text) from public, anon;
grant execute on function public.reportar_pago(uuid, text) to authenticated;

create function public.cancelar_membresia(p_negocio uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'America/Costa_Rica')::date;
begin
  if not public.es_dueno(p_negocio) then raise exception 'Solo la persona dueña cancela la membresía' using errcode = '42501'; end if;
  update public.negocios set estado = 'cancelada' where id = p_negocio;
  update public.suscripciones set cancelada_en = v_hoy, borrar_desde = v_hoy + 30, actualizada = now() where negocio_id = p_negocio;
  perform public.anotar(p_negocio, 'membresía cancelada');
end;
$$;
revoke execute on function public.cancelar_membresia(uuid) from public, anon;
grant execute on function public.cancelar_membresia(uuid) to authenticated;

-- Aprobar o rechazar un pago (Deep: panel interno o aviso de la pasarela) ------------------
create function public._aprobar_pago(p_pago uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.pagos;
  s public.suscripciones;
  v_hoy date := (now() at time zone 'America/Costa_Rica')::date;
  v_hasta date;
begin
  select * into p from public.pagos where id = p_pago for update;
  if not found then raise exception 'No encontramos ese pago' using errcode = 'P0001'; end if;
  if p.estado = 'aprobado' then return; end if; -- repetir no cambia nada
  select * into s from public.suscripciones where negocio_id = p.negocio_id for update;
  -- Un mes más desde el próximo cobro (o desde hoy, si ya venció o venía del piloto).
  v_hasta := (greatest(coalesce(s.proximo_cobro, v_hoy), v_hoy) + interval '1 month')::date;
  update public.pagos set estado = 'aprobado', periodo_hasta = v_hasta, revisado_en = now() where id = p.id;
  update public.suscripciones set proximo_cobro = v_hasta, atrasada_desde = null, solo_lectura_desde = null,
    cancelada_en = null, borrar_desde = null, actualizada = now() where negocio_id = p.negocio_id;
  update public.negocios set estado = 'activa' where id = p.negocio_id;
  insert into public.eventos (negocio_id, accion, detalle) values (p.negocio_id, 'pago aprobado', jsonb_build_object('monto', p.monto, 'hasta', v_hasta));
end;
$$;
revoke execute on function public._aprobar_pago(uuid) from public, anon, authenticated;

create function public._rechazar_pago(p_pago uuid, p_nota text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pagos set estado = 'rechazado', nota = p_nota, revisado_en = now() where id = p_pago and estado = 'reportado';
end;
$$;
revoke execute on function public._rechazar_pago(uuid, text) from public, anon, authenticated;

-- Pago con tarjeta avisado por la pasarela (webhook): crea y aprueba en un paso, una sola vez.
create function public.pago_de_pasarela(p_evento text, p_negocio uuid, p_monto numeric, p_referencia text, p_aprobado boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if exists (select 1 from public.pagos where evento_id = p_evento) then return 'repetido'; end if;
  if not exists (select 1 from public.negocios where id = p_negocio) then return 'negocio desconocido'; end if;
  insert into public.pagos (negocio_id, plan_id, monto, metodo, estado, referencia, evento_id, reportado_por)
  values (p_negocio, (select plan_id from public.suscripciones where negocio_id = p_negocio), p_monto, 'tarjeta',
          case when p_aprobado then 'reportado' else 'rechazado' end, left(p_referencia, 80), p_evento, null)
  returning id into v_id;
  if p_aprobado then perform public._aprobar_pago(v_id); end if;
  return case when p_aprobado then 'aprobado' else 'rechazado' end;
end;
$$;
revoke execute on function public.pago_de_pasarela(text, uuid, numeric, text, boolean) from public, anon, authenticated;
grant execute on function public.pago_de_pasarela(text, uuid, numeric, text, boolean) to service_role;

-- Tarea diaria: avanza los estados y deja los avisos de cobro en la cola de WhatsApp.
create function public.ciclo_membresias() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'America/Costa_Rica')::date;
  r record;
  v_cambios jsonb := '{"atrasadas": 0, "solo_lectura": 0, "canceladas": 0, "avisos": 0}';
begin
  -- Venció el piloto o el mes pagado, sin pago: atrasada.
  for r in select n.id from public.negocios n join public.suscripciones s on s.negocio_id = n.id
           where n.estado in ('piloto', 'activa') and coalesce(s.proximo_cobro, n.piloto_hasta) < v_hoy loop
    update public.negocios set estado = 'atrasada' where id = r.id;
    update public.suscripciones set atrasada_desde = v_hoy, actualizada = now() where negocio_id = r.id;
    v_cambios := jsonb_set(v_cambios, '{atrasadas}', to_jsonb((v_cambios ->> 'atrasadas')::int + 1));
  end loop;
  -- Más de 7 días atrasada: solo lectura.
  for r in select n.id from public.negocios n join public.suscripciones s on s.negocio_id = n.id
           where n.estado = 'atrasada' and s.atrasada_desde + 7 < v_hoy loop
    update public.negocios set estado = 'solo_lectura' where id = r.id;
    update public.suscripciones set solo_lectura_desde = v_hoy, actualizada = now() where negocio_id = r.id;
    v_cambios := jsonb_set(v_cambios, '{solo_lectura}', to_jsonb((v_cambios ->> 'solo_lectura')::int + 1));
  end loop;
  -- Más de 30 días en solo lectura: cancelada (y 30 días más para exportar).
  for r in select n.id from public.negocios n join public.suscripciones s on s.negocio_id = n.id
           where n.estado = 'solo_lectura' and s.solo_lectura_desde + 30 < v_hoy loop
    update public.negocios set estado = 'cancelada' where id = r.id;
    update public.suscripciones set cancelada_en = v_hoy, borrar_desde = v_hoy + 30, actualizada = now() where negocio_id = r.id;
    v_cambios := jsonb_set(v_cambios, '{canceladas}', to_jsonb((v_cambios ->> 'canceladas')::int + 1));
  end loop;
  -- Aviso diario mientras esté atrasada (y uno al pasar a solo lectura), si el negocio tiene WhatsApp.
  for r in select n.id, n.nombre, n.telefono, n.estado, s.atrasada_desde, p.precio
           from public.negocios n join public.suscripciones s on s.negocio_id = n.id join public.planes p on p.id = s.plan_id
           where n.telefono is not null and (n.estado = 'atrasada' or (n.estado = 'solo_lectura' and s.solo_lectura_desde = v_hoy)) loop
    insert into public.mensajes (negocio_id, tipo, ref, telefono, plantilla, parametros, texto)
    values (r.id, 'cobro', 'cobro-' || r.estado || '@' || v_hoy, r.telefono, 'aviso_cobro',
            jsonb_build_array(r.nombre, replace(to_char(r.precio, 'FM999G999G999'), ',', ' '),
                              case when r.estado = 'atrasada' then to_char(r.atrasada_desde + 7, 'DD/MM') else 'hoy' end),
            case when r.estado = 'atrasada'
              then format('Deep: la membresía de %s está pendiente (₡%s). Pagá antes del %s para no pasar a solo lectura. Abrí Deep → Membresía.',
                          r.nombre, replace(to_char(r.precio, 'FM999G999G999'), ',', ' '), to_char(r.atrasada_desde + 7, 'DD/MM'))
              else format('Deep: %s pasó a solo lectura. Tus datos están a salvo; pagá en Deep → Membresía para seguir anotando.', r.nombre) end)
    on conflict do nothing;
    if found then v_cambios := jsonb_set(v_cambios, '{avisos}', to_jsonb((v_cambios ->> 'avisos')::int + 1)); end if;
  end loop;
  return v_cambios;
end;
$$;
revoke execute on function public.ciclo_membresias() from public, anon, authenticated;
grant execute on function public.ciclo_membresias() to service_role;

-- Los respaldos no incluyen pagos ni suscripción: eso es de Deep, no del negocio.
