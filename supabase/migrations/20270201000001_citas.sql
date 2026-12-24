-- Deep · semana 4: citas y clientes
--
-- Los clientes reservan sin cuenta desde el link del negocio. Igual que con los
-- pedidos, nunca tocan tablas: pasan por ver_agenda() y reservar_cita_publica().
-- La base de datos garantiza que dos citas activas nunca se crucen.

create extension if not exists btree_gist with schema extensions;

-- Servicios y horario los define el dueño (precios incluidos); el equipo los ve.
drop policy "miembros agregan" on public.servicios;
drop policy "miembros editan" on public.servicios;
create policy "el dueño agrega servicios" on public.servicios
  for insert to authenticated with check (public.es_dueno(negocio_id));
create policy "el dueño edita servicios" on public.servicios
  for update to authenticated using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));
drop policy "miembros agregan" on public.horarios;
drop policy "miembros editan" on public.horarios;
create policy "el dueño agrega horarios" on public.horarios
  for insert to authenticated with check (public.es_dueno(negocio_id));
create policy "el dueño edita horarios" on public.horarios
  for update to authenticated using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));

-- Sin choques: dos citas pendientes o confirmadas del mismo negocio no pueden cruzarse.
alter table public.citas
  add column inicio timestamp generated always as (fecha + hora) stored,
  add column fin timestamp generated always as (fecha + hora + make_interval(mins => minutos)) stored,
  add column notas text not null default '' check (char_length(notas) <= 300),
  add column creado_por uuid default auth.uid(),
  add constraint citas_telefono check (telefono ~ '^[0-9]{8}$'),
  add constraint citas_sin_choques exclude using gist (negocio_id with =, tsrange(inicio, fin) with &&)
    where (estado in ('pendiente', 'confirmada'));

-- Visitas: una por cita o pedido, para que nunca se cuente dos veces.
create unique index visitas_ref_idx on public.visitas (negocio_id, ref);

-- Agenda pública ---------------------------------------------------------------
-- Devuelve servicios, horario y los tramos ocupados de los próximos días, sin
-- nombres ni teléfonos de otros clientes.
create function public.ver_agenda(p_slug text, p_dias integer default 21)
returns table (negocio text, tipo public.tipo_negocio, telefono text, abierto boolean, hoy date, ahora time,
               servicios jsonb, horario jsonb, ocupado jsonb)
language sql stable security definer set search_path = '' as $$
  with n as (select * from public.negocios where slug = p_slug),
       r as (select (now() at time zone 'America/Costa_Rica') as momento)
  select n.nombre, n.tipo, n.telefono, n.estado in ('piloto', 'activa', 'atrasada'),
    r.momento::date, r.momento::time(0),
    coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nombre', s.nombre, 'minutos', s.minutos, 'precio', s.precio) order by s.nombre)
              from public.servicios s where s.negocio_id = n.id and s.activo), '[]'),
    coalesce((select jsonb_agg(jsonb_build_object('dia', h.dia, 'abre', to_char(h.abre, 'HH24:MI'), 'cierra', to_char(h.cierra, 'HH24:MI')) order by h.dia, h.abre)
              from public.horarios h where h.negocio_id = n.id), '[]'),
    coalesce((select jsonb_agg(jsonb_build_object('fecha', c.fecha, 'hora', to_char(c.hora, 'HH24:MI'), 'minutos', c.minutos))
              from public.citas c where c.negocio_id = n.id and c.estado in ('pendiente', 'confirmada')
                and c.fecha between r.momento::date and r.momento::date + least(greatest(p_dias, 1), 60)), '[]')
  from n, r;
$$;
grant execute on function public.ver_agenda(text, integer) to anon, authenticated;

-- Reserva pública -----------------------------------------------------------------
create function public.reservar_cita_publica(
  p_slug text, p_servicio uuid, p_fecha date, p_hora time, p_nombre text, p_telefono text, p_acepta boolean, p_notas text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  n public.negocios;
  s public.servicios;
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_tel text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_ahora timestamp := now() at time zone 'America/Costa_Rica';
  v_id uuid;
begin
  select * into n from public.negocios where slug = p_slug;
  if not found or n.estado not in ('piloto', 'activa', 'atrasada') then
    raise exception 'Este negocio no está recibiendo reservas en línea' using errcode = 'P0001';
  end if;
  select * into s from public.servicios where id = p_servicio and negocio_id = n.id and activo;
  if not found then
    raise exception 'Ese servicio ya no está disponible' using errcode = 'P0001';
  end if;
  if char_length(v_nombre) not between 1 and 80 then
    raise exception 'Escribí tu nombre' using errcode = 'P0001';
  end if;
  v_tel := regexp_replace(v_tel, '^(00)?506(?=[0-9]{8}$)', '');
  if v_tel !~ '^[0-9]{8}$' then
    raise exception 'Escribí un teléfono de 8 dígitos para confirmarte la cita' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_notas, ''))) > 300 then
    raise exception 'Las notas pueden tener hasta 300 letras' using errcode = 'P0001';
  end if;
  if p_fecha + p_hora <= v_ahora or p_fecha > v_ahora::date + 60 then
    raise exception 'Elegí una fecha de hoy en adelante, dentro de los próximos dos meses' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.horarios h where h.negocio_id = n.id and h.dia = extract(dow from p_fecha)
                 and p_hora >= h.abre and p_hora + make_interval(mins => s.minutos) <= h.cierra) then
    raise exception 'Esa hora está fuera del horario del negocio' using errcode = 'P0001';
  end if;
  -- Freno contra abusos: una persona no aparta media agenda.
  if (select count(*) from public.citas c where c.negocio_id = n.id and c.telefono = v_tel
      and c.estado in ('pendiente', 'confirmada') and c.fecha >= v_ahora::date) >= 3 then
    raise exception 'Ya tenés 3 citas próximas. Escribile al negocio si necesitás otra' using errcode = 'P0001';
  end if;

  begin
    insert into public.citas (negocio_id, servicio_id, nombre, telefono, fecha, hora, minutos, precio, acepta, notas, creado_por)
    values (n.id, s.id, v_nombre, v_tel, p_fecha, p_hora, s.minutos, s.precio, coalesce(p_acepta, false), btrim(coalesce(p_notas, '')), null)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'Ese espacio ya no está libre. Elegí otra hora' using errcode = 'P0001';
  end;
  return v_id;
end;
$$;
grant execute on function public.reservar_cita_publica(text, uuid, date, time, text, text, boolean, text) to anon, authenticated;

-- Citas desde la app --------------------------------------------------------------
-- El equipo anota citas (llamadas, gente que pasa) sin poder ponerles un estado
-- a mano: el estado solo cambia con cambiar_estado_cita, que lleva la caja y los
-- clientes al día.
revoke insert, update on public.citas from authenticated;
grant insert (negocio_id, servicio_id, nombre, telefono, fecha, hora, minutos, precio, acepta, notas) on public.citas to authenticated;
grant update (recordada, notas) on public.citas to authenticated;

create function public.reprogramar_cita(p_id uuid, p_fecha date, p_hora time) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.citas;
begin
  select * into c from public.citas where id = p_id for update;
  if not found or not public.es_miembro(c.negocio_id) then
    raise exception 'No encontramos esa cita' using errcode = 'P0001';
  end if;
  if c.estado not in ('pendiente', 'confirmada') then
    raise exception 'Esa cita ya está cerrada' using errcode = 'P0001';
  end if;
  begin
    -- Cambió la fecha: hay que volver a recordarla y confirmarla.
    update public.citas set fecha = p_fecha, hora = p_hora, estado = 'pendiente', recordada = false where id = p_id;
  exception when exclusion_violation then
    raise exception 'Ese espacio ya no está libre. Elegí otra hora' using errcode = 'P0001';
  end;
end;
$$;
revoke execute on function public.reprogramar_cita(uuid, date, time) from public, anon;
grant execute on function public.reprogramar_cita(uuid, date, time) to authenticated;

-- Al marcarla cumplida: la venta entra a la caja y el cliente suma la visita.
create function public.cambiar_estado_cita(p_id uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.citas;
  v_cliente uuid;
  v_servicio text;
begin
  select * into c from public.citas where id = p_id for update;
  if not found or not public.es_miembro(c.negocio_id) then
    raise exception 'No encontramos esa cita' using errcode = 'P0001';
  end if;
  if not (c.estado = 'pendiente' and p_estado in ('confirmada', 'cumplida', 'ausente', 'cancelada')
       or c.estado = 'confirmada' and p_estado in ('cumplida', 'ausente', 'cancelada')) then
    raise exception 'Esa cita ya no puede cambiar a ese estado' using errcode = 'P0001';
  end if;
  if p_estado in ('cumplida', 'ausente') and c.fecha > (now() at time zone 'America/Costa_Rica')::date then
    raise exception 'Esa cita todavía no ha llegado' using errcode = 'P0001';
  end if;

  update public.citas set estado = p_estado where id = p_id;

  if p_estado = 'cumplida' then
    select nombre into v_servicio from public.servicios where id = c.servicio_id;
    if c.precio > 0 then
      insert into public.movimientos_caja (negocio_id, tipo, concepto, monto, fecha, origen, ref, creado_por)
      values (c.negocio_id, 'venta', left(coalesce(v_servicio, 'Cita') || ' · ' || c.nombre, 160), c.precio,
              least(c.fecha, (now() at time zone 'America/Costa_Rica')::date), 'cita', c.id::text, (select auth.uid()));
    end if;
    insert into public.clientes (negocio_id, nombre, telefono, acepta)
    values (c.negocio_id, c.nombre, c.telefono, c.acepta)
    on conflict (negocio_id, telefono) do update set acepta = public.clientes.acepta or excluded.acepta
    returning id into v_cliente;
    insert into public.visitas (negocio_id, cliente_id, ref, fecha, monto, detalle)
    values (c.negocio_id, v_cliente, 'cita-' || c.id, c.fecha, c.precio, coalesce(v_servicio, 'Cita'))
    on conflict (negocio_id, ref) do nothing;
  end if;
end;
$$;
revoke execute on function public.cambiar_estado_cita(uuid, text) from public, anon;
grant execute on function public.cambiar_estado_cita(uuid, text) to authenticated;

-- Clientes --------------------------------------------------------------------------
-- Canjear el premio de la tarjeta de sellos: solo si ya juntó los 8.
create function public.canjear_premio(p_cliente uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.clientes c set sellos_usados = sellos_usados + 8
  where c.id = p_cliente
    and (select count(*) from public.visitas v where v.cliente_id = c.id) - c.sellos_usados >= 8;
  if not found then
    raise exception 'Todavía le faltan sellos' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.canjear_premio(uuid) from public, anon;
grant execute on function public.canjear_premio(uuid) to authenticated;

-- Horario: se reemplaza completo en una sola operación (si algo falla, queda el anterior).
create function public.guardar_horario(p_negocio uuid, p_filas jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.es_dueno(p_negocio) then
    raise exception 'Solo la persona dueña cambia el horario' using errcode = '42501';
  end if;
  delete from public.horarios where negocio_id = p_negocio;
  insert into public.horarios (negocio_id, dia, abre, cierra)
  select p_negocio, (f ->> 'dia')::smallint, (f ->> 'abre')::time, (f ->> 'cierra')::time
  from jsonb_array_elements(coalesce(p_filas, '[]')) f;
end;
$$;
revoke execute on function public.guardar_horario(uuid, jsonb) from public, anon;
grant execute on function public.guardar_horario(uuid, jsonb) to authenticated;
