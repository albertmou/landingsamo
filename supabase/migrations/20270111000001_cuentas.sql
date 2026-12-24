-- Deep · cuentas, negocios, miembros e invitaciones
--
-- Regla de oro: toda fila de datos pertenece a un negocio (negocio_id) y la
-- seguridad por fila (RLS) solo deja leer o escribir a sus miembros. Un error en
-- la aplicación no alcanza para mostrar datos de otro negocio.

create type public.rol_miembro as enum ('dueno', 'empleado');
create type public.tipo_negocio as enum ('soda', 'pulperia', 'salon', 'ferreteria', 'panaderia', 'servicios', 'otro');
create type public.estado_membresia as enum ('piloto', 'activa', 'atrasada', 'solo_lectura', 'cancelada');

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  tipo public.tipo_negocio not null,
  telefono text check (telefono is null or telefono ~ '^[0-9]{8}$'),
  slug text not null unique,
  -- Membresía: solo la cambia Deep (cobros), nunca el negocio desde la app.
  estado public.estado_membresia not null default 'piloto',
  piloto_hasta date default (current_date + 90),
  creado_en timestamptz not null default now()
);

create table public.miembros (
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  rol public.rol_miembro not null,
  nombre text,
  correo text,
  creado_en timestamptz not null default now(),
  primary key (negocio_id, usuario_id)
);
create index miembros_usuario_idx on public.miembros (usuario_id);

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  rol public.rol_miembro not null default 'empleado',
  nombre text check (nombre is null or char_length(btrim(nombre)) between 1 and 80),
  -- 36 caracteres al azar: es la llave de la invitación, se comparte por WhatsApp.
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  creada_por uuid not null default auth.uid() references auth.users (id) on delete cascade,
  creada_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '7 days',
  aceptada_por uuid references auth.users (id) on delete set null,
  aceptada_en timestamptz,
  revocada boolean not null default false
);
create index invitaciones_negocio_idx on public.invitaciones (negocio_id);

-- Bitácora de lo importante: quién hizo qué, cuándo y en qué negocio.
create table public.eventos (
  id bigint generated always as identity primary key,
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  usuario_id uuid references auth.users (id) on delete set null,
  accion text not null,
  detalle jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
create index eventos_negocio_idx on public.eventos (negocio_id, creado_en desc);

-- ---------------------------------------------------------------------------
-- Funciones de permiso (usadas por las políticas de todas las tablas)
-- ---------------------------------------------------------------------------

create function public.es_miembro(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros m where m.negocio_id = n and m.usuario_id = (select auth.uid()));
$$;

create function public.es_dueno(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros m
    where m.negocio_id = n and m.usuario_id = (select auth.uid()) and m.rol = 'dueno'
  );
$$;

-- ---------------------------------------------------------------------------
-- Seguridad por fila
-- ---------------------------------------------------------------------------

alter table public.negocios enable row level security;
alter table public.miembros enable row level security;
alter table public.invitaciones enable row level security;
alter table public.eventos enable row level security;

-- Nada de esto es para visitantes sin sesión.
revoke all on public.negocios, public.miembros, public.invitaciones, public.eventos from anon;

create policy "miembros ven su negocio" on public.negocios
  for select to authenticated using (public.es_miembro(id));
create policy "el dueño edita su negocio" on public.negocios
  for update to authenticated using (public.es_dueno(id)) with check (public.es_dueno(id));
-- El dueño solo puede cambiar estos datos; la membresía la maneja Deep.
revoke update on public.negocios from authenticated;
grant update (nombre, tipo, telefono) on public.negocios to authenticated;
-- Los negocios se crean con crear_negocio(); no se borran desde la app.

create policy "miembros ven al equipo" on public.miembros
  for select to authenticated using (public.es_miembro(negocio_id));
create policy "el dueño cambia roles de otros" on public.miembros
  for update to authenticated
  using (public.es_dueno(negocio_id) and usuario_id <> (select auth.uid()))
  with check (public.es_dueno(negocio_id));
revoke update on public.miembros from authenticated;
grant update (rol, nombre) on public.miembros to authenticated;
-- El dueño quita a otros; un empleado puede salirse solo. Un dueño no puede
-- quitarse a sí mismo: así ningún negocio queda sin dueño.
create policy "quitar miembros" on public.miembros
  for delete to authenticated using (
    (public.es_dueno(negocio_id) and usuario_id <> (select auth.uid()))
    or (usuario_id = (select auth.uid()) and rol = 'empleado')
  );

create policy "el dueño ve las invitaciones" on public.invitaciones
  for select to authenticated using (public.es_dueno(negocio_id));
create policy "el dueño invita" on public.invitaciones
  for insert to authenticated with check (
    public.es_dueno(negocio_id) and creada_por = (select auth.uid())
    and aceptada_por is null and aceptada_en is null and revocada = false
  );
create policy "el dueño revoca" on public.invitaciones
  for update to authenticated using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));
revoke update on public.invitaciones from authenticated;
grant update (revocada) on public.invitaciones to authenticated;

create policy "el dueño ve la bitácora" on public.eventos
  for select to authenticated using (public.es_dueno(negocio_id));
revoke insert, update, delete on public.eventos from authenticated;

-- ---------------------------------------------------------------------------
-- Acciones que necesitan saltarse RLS de forma controlada
-- ---------------------------------------------------------------------------

create function public.anotar(n uuid, accion text, detalle jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.eventos (negocio_id, usuario_id, accion, detalle) values (n, (select auth.uid()), accion, detalle);
$$;
revoke execute on function public.anotar(uuid, text, jsonb) from public, anon, authenticated;

-- Crea el negocio y deja a quien lo crea como dueño, en una sola operación.
create function public.crear_negocio(p_nombre text, p_tipo public.tipo_negocio, p_telefono text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := (select auth.uid());
  nuevo uuid;
  base text;
begin
  if yo is null then
    raise exception 'Necesitás iniciar sesión' using errcode = '28000';
  end if;
  if (select count(*) from public.miembros where usuario_id = yo and rol = 'dueno') >= 3 then
    raise exception 'Llegaste al máximo de 3 negocios por cuenta' using errcode = 'P0001';
  end if;
  base := btrim(regexp_replace(lower(translate(btrim(p_nombre), 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiouun')), '[^a-z0-9]+', '-', 'g'), '-');
  insert into public.negocios (nombre, tipo, telefono, slug)
  values (btrim(p_nombre), p_tipo, nullif(regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g'), ''),
          left(coalesce(nullif(base, ''), 'negocio'), 40) || '-' || substr(md5(gen_random_uuid()::text), 1, 5))
  returning id into nuevo;
  insert into public.miembros (negocio_id, usuario_id, rol, correo)
  values (nuevo, yo, 'dueno', (select auth.jwt() ->> 'email'));
  perform public.anotar(nuevo, 'negocio_creado', jsonb_build_object('nombre', btrim(p_nombre)));
  return nuevo;
end;
$$;
revoke execute on function public.crear_negocio(text, public.tipo_negocio, text) from public, anon;
grant execute on function public.crear_negocio(text, public.tipo_negocio, text) to authenticated;

-- Qué dice una invitación, para mostrarla antes de aceptar (incluso sin sesión).
create function public.ver_invitacion(p_token text)
returns table (negocio text, rol public.rol_miembro, nombre text, estado text)
language sql stable security definer set search_path = '' as $$
  select n.nombre, i.rol, i.nombre,
    case
      when i.revocada then 'revocada'
      when i.aceptada_en is not null then 'usada'
      when i.vence_en < now() then 'vencida'
      else 'valida'
    end
  from public.invitaciones i join public.negocios n on n.id = i.negocio_id
  where i.token = p_token;
$$;
grant execute on function public.ver_invitacion(text) to anon, authenticated;

-- Acepta una invitación válida: quien tiene sesión entra al negocio con ese rol.
create function public.aceptar_invitacion(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := (select auth.uid());
  inv public.invitaciones;
begin
  if yo is null then
    raise exception 'Necesitás iniciar sesión' using errcode = '28000';
  end if;
  select * into inv from public.invitaciones where token = p_token for update;
  if not found or inv.revocada or inv.aceptada_en is not null or inv.vence_en < now() then
    raise exception 'La invitación no es válida o ya se usó' using errcode = 'P0001';
  end if;
  insert into public.miembros (negocio_id, usuario_id, rol, nombre, correo)
  values (inv.negocio_id, yo, inv.rol, inv.nombre, (select auth.jwt() ->> 'email'))
  on conflict (negocio_id, usuario_id) do nothing;
  update public.invitaciones set aceptada_por = yo, aceptada_en = now() where id = inv.id;
  perform public.anotar(inv.negocio_id, 'invitacion_aceptada', jsonb_build_object('rol', inv.rol));
  return inv.negocio_id;
end;
$$;
revoke execute on function public.aceptar_invitacion(text) from public, anon;
grant execute on function public.aceptar_invitacion(text) to authenticated;

-- Bitácora automática de invitaciones y cambios en el equipo.
create function public.anotar_equipo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Un IF por tabla: SQL no garantiza que "a and b" deje de evaluar b si a es
  -- falso, y cada tabla tiene columnas distintas.
  if tg_table_name = 'invitaciones' then
    if tg_op = 'INSERT' then
      perform public.anotar(new.negocio_id, 'invitacion_creada', jsonb_build_object('rol', new.rol, 'nombre', new.nombre));
    elsif new.revocada and not old.revocada then
      perform public.anotar(new.negocio_id, 'invitacion_revocada', jsonb_build_object('nombre', new.nombre));
    end if;
  elsif tg_op = 'DELETE' then
    perform public.anotar(old.negocio_id, 'miembro_quitado', jsonb_build_object('correo', old.correo, 'rol', old.rol));
  elsif new.rol <> old.rol then
    perform public.anotar(new.negocio_id, 'rol_cambiado', jsonb_build_object('correo', new.correo, 'rol', new.rol));
  end if;
  return coalesce(new, old);
end;
$$;
create trigger invitaciones_bitacora after insert or update on public.invitaciones
  for each row execute function public.anotar_equipo();
create trigger miembros_bitacora after update or delete on public.miembros
  for each row execute function public.anotar_equipo();
