-- Deep · semana 2: archivos de facturas y registro de una factura en una sola operación

-- Archivos originales ----------------------------------------------------------
-- Cada archivo vive en facturas/<negocio_id>/<archivo>. Solo los miembros de ese
-- negocio lo pueden ver o subir; solo el dueño lo puede borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('facturas', 'facturas', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'])
on conflict (id) do nothing;

create policy "miembros ven los archivos de su negocio" on storage.objects
  for select to authenticated using (
    bucket_id = 'facturas'
    and (storage.foldername(name))[1] in (select m.negocio_id::text from public.miembros m where m.usuario_id = (select auth.uid()))
  );
create policy "miembros suben archivos a su negocio" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'facturas'
    and (storage.foldername(name))[1] in (select m.negocio_id::text from public.miembros m where m.usuario_id = (select auth.uid()))
  );
create policy "el dueño borra archivos de su negocio" on storage.objects
  for delete to authenticated using (
    bucket_id = 'facturas'
    and (storage.foldername(name))[1] in (
      select m.negocio_id::text from public.miembros m where m.usuario_id = (select auth.uid()) and m.rol = 'dueno'
    )
  );

-- Registrar una factura ----------------------------------------------------------
-- Guarda la factura revisada, suma cada línea al inventario y, si se pide, anota el
-- gasto en la caja. Todo o nada. Corre con los permisos de quien la llama (RLS aplica).
-- p_lineas trae las líneas ya normalizadas por la app: [{clave, nombre, unidad, cantidad, costo}].
create function public.registrar_factura(
  p_negocio uuid,
  p_datos jsonb,
  p_lineas jsonb,
  p_archivo text,
  p_origen text,
  p_en_caja boolean
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  hoy date := (now() at time zone 'America/Costa_Rica')::date;
  v_fecha date;
  v_total numeric;
  v_id uuid;
  l jsonb;
begin
  p_archivo := nullif(btrim(p_archivo), ''); -- vacío = factura sin archivo
  if not public.es_miembro(p_negocio) then
    raise exception 'No sos parte de este negocio' using errcode = '42501';
  end if;
  if p_archivo is not null and split_part(p_archivo, '/', 1) <> p_negocio::text then
    raise exception 'El archivo no pertenece a este negocio' using errcode = '22023';
  end if;
  if jsonb_typeof(p_lineas) <> 'array' then
    raise exception 'Faltan las líneas de la factura' using errcode = '22023';
  end if;

  v_fecha := case when p_datos ->> 'fecha' ~ '^\d{4}-\d{2}-\d{2}$' then (p_datos ->> 'fecha')::date else hoy end;
  v_total := coalesce(
    (p_datos ->> 'total')::numeric,
    (p_datos ->> 'subtotal')::numeric,
    (select sum((x ->> 'total')::numeric) from jsonb_array_elements(p_datos -> 'lineas') x)
  );

  insert into public.facturas (negocio_id, proveedor, numero, fecha, moneda, total, datos, archivo, origen, en_caja)
  values (p_negocio, p_datos ->> 'proveedor', p_datos ->> 'numero', v_fecha, p_datos ->> 'moneda', v_total,
          p_datos, p_archivo, p_origen, coalesce(p_en_caja, false))
  returning id into v_id;

  for l in select * from jsonb_array_elements(p_lineas) loop
    insert into public.productos (negocio_id, clave, nombre, unidad, existencias, ultimo_costo, proveedor, actualizado)
    values (p_negocio, l ->> 'clave', l ->> 'nombre', coalesce(l ->> 'unidad', 'unid'), (l ->> 'cantidad')::numeric,
            (l ->> 'costo')::numeric, p_datos ->> 'proveedor', v_fecha)
    on conflict (negocio_id, clave) do update set
      existencias = public.productos.existencias + excluded.existencias,
      ultimo_costo = coalesce(excluded.ultimo_costo, public.productos.ultimo_costo),
      proveedor = coalesce(excluded.proveedor, public.productos.proveedor),
      actualizado = greatest(public.productos.actualizado, excluded.actualizado);
  end loop;

  -- Solo facturas en colones van a la caja: la caja lleva colones.
  if coalesce(p_en_caja, false) and coalesce(v_total, 0) > 0 and coalesce(p_datos ->> 'moneda', 'CRC') = 'CRC' then
    insert into public.movimientos_caja (negocio_id, tipo, concepto, monto, fecha, categoria, origen, ref)
    values (p_negocio, 'gasto',
            left('Factura ' || coalesce(right(p_datos ->> 'numero', 6) || ' ', '') || 'de ' || coalesce(p_datos ->> 'proveedor', 'proveedor'), 160),
            round(v_total, 2), v_fecha, 'Insumos y mercadería', 'factura', v_id::text);
  end if;

  return v_id;
end;
$$;
revoke execute on function public.registrar_factura(uuid, jsonb, jsonb, text, text, boolean) from public, anon;
grant execute on function public.registrar_factura(uuid, jsonb, jsonb, text, text, boolean) to authenticated;
