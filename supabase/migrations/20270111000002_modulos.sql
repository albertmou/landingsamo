-- Deep · tablas de los módulos del piloto
--
-- Siguen los tipos de los motores (src/lib/motores y las demos). Todas llevan
-- negocio_id y la misma regla: los miembros leen y escriben, solo el dueño borra.
-- Las referencias entre tablas incluyen negocio_id, así una fila nunca puede
-- apuntar a un cliente o servicio de otro negocio.

-- Inventario -----------------------------------------------------------------

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  clave text not null, -- nombre y unidad normalizados (productKey)
  nombre text not null check (char_length(btrim(nombre)) between 1 and 120),
  unidad text not null default 'unid',
  existencias numeric(14, 3) not null default 0,
  minimo numeric(14, 3) check (minimo is null or minimo >= 0),
  ultimo_costo numeric(14, 2) check (ultimo_costo is null or ultimo_costo >= 0),
  proveedor text,
  actualizado date not null default current_date,
  unique (negocio_id, clave)
);

create table public.facturas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  proveedor text,
  numero text,
  fecha date,
  moneda text check (moneda is null or moneda in ('CRC', 'USD', 'OTRA')),
  total numeric(14, 2),
  datos jsonb not null, -- la transcripción revisada (InvoiceData)
  archivo text, -- ruta del original en el almacenamiento de archivos
  origen text not null check (origen in ('ia', 'ejemplo', 'manual')),
  en_caja boolean not null default false,
  creado_por uuid default auth.uid() references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index facturas_negocio_idx on public.facturas (negocio_id, creado_en desc);

-- Caja -------------------------------------------------------------------------

create table public.movimientos_caja (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  tipo text not null check (tipo in ('venta', 'gasto')),
  concepto text not null check (char_length(btrim(concepto)) between 1 and 160),
  monto numeric(14, 2) not null check (monto > 0),
  fecha date not null default current_date,
  categoria text, -- solo gastos (ExpenseCategory)
  origen text not null default 'manual' check (origen in ('manual', 'pedido', 'cita', 'factura')),
  ref text, -- id del pedido, cita o factura que lo originó
  creado_por uuid default auth.uid() references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index movimientos_negocio_fecha_idx on public.movimientos_caja (negocio_id, fecha desc);

-- Catálogo y pedidos -------------------------------------------------------------

create table public.articulos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 1 and 120),
  descripcion text,
  categoria text,
  precio numeric(14, 2) not null check (precio >= 0),
  activo boolean not null default true,
  receta jsonb not null default '[]'::jsonb, -- [{producto: clave, cantidad}]
  orden integer not null default 0
);
create index articulos_negocio_idx on public.articulos (negocio_id, orden);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  fecha date not null default current_date,
  hora time not null default localtime,
  nombre text not null,
  telefono text,
  acepta boolean not null default false, -- pidió recibir promociones
  lineas jsonb not null,
  notas text not null default '',
  total numeric(14, 2) not null check (total >= 0),
  estado text not null default 'nuevo' check (estado in ('nuevo', 'preparando', 'listo', 'entregado', 'cancelado')),
  creado_en timestamptz not null default now()
);
create index pedidos_negocio_idx on public.pedidos (negocio_id, fecha desc);

-- Clientes ---------------------------------------------------------------------

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null,
  telefono text not null check (telefono ~ '^[0-9]{8}$'),
  cumple text check (cumple is null or cumple ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),
  acepta boolean not null default false, -- dio permiso para recibir promociones
  sellos_usados integer not null default 0 check (sellos_usados >= 0),
  resena_pedida date,
  creado_en timestamptz not null default now(),
  unique (negocio_id, telefono),
  unique (id, negocio_id)
);

create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  cliente_id uuid not null,
  ref text not null, -- pedido, cita o venta que la originó
  fecha date not null,
  monto numeric(14, 2) not null default 0,
  detalle text not null default '',
  foreign key (cliente_id, negocio_id) references public.clientes (id, negocio_id) on delete cascade
);
create index visitas_cliente_idx on public.visitas (cliente_id, fecha desc);

create table public.cupones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  cliente_id uuid not null,
  codigo text not null,
  motivo text not null,
  descuento integer not null check (descuento between 1 and 100),
  vence date not null,
  usado date,
  unique (negocio_id, codigo),
  foreign key (cliente_id, negocio_id) references public.clientes (id, negocio_id) on delete cascade
);

-- Citas ------------------------------------------------------------------------

create table public.servicios (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null,
  minutos integer not null check (minutos between 5 and 600),
  precio numeric(14, 2) not null check (precio >= 0),
  activo boolean not null default true,
  unique (id, negocio_id)
);

create table public.horarios (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  dia smallint not null check (dia between 0 and 6), -- 0 = domingo
  abre time not null,
  cierra time not null,
  check (abre < cierra)
);
create index horarios_negocio_idx on public.horarios (negocio_id, dia);

create table public.citas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  servicio_id uuid,
  nombre text not null,
  telefono text not null,
  fecha date not null,
  hora time not null,
  minutos integer not null check (minutos > 0), -- copia del servicio al reservar
  precio numeric(14, 2) not null check (precio >= 0),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cumplida', 'ausente', 'cancelada')),
  recordada boolean not null default false,
  acepta boolean not null default false,
  creado_en timestamptz not null default now(),
  foreign key (servicio_id, negocio_id) references public.servicios (id, negocio_id) on delete set null (servicio_id)
);
create index citas_negocio_fecha_idx on public.citas (negocio_id, fecha, hora);

-- ---------------------------------------------------------------------------
-- Seguridad por fila: la misma regla para todas las tablas de módulos
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['productos', 'facturas', 'articulos', 'pedidos', 'clientes', 'visitas', 'cupones', 'servicios', 'horarios', 'citas']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy "miembros leen" on public.%I for select to authenticated using (public.es_miembro(negocio_id))', t);
    execute format('create policy "miembros agregan" on public.%I for insert to authenticated with check (public.es_miembro(negocio_id))', t);
    execute format('create policy "miembros editan" on public.%I for update to authenticated using (public.es_miembro(negocio_id)) with check (public.es_miembro(negocio_id))', t);
    execute format('create policy "el dueño borra" on public.%I for delete to authenticated using (public.es_dueno(negocio_id))', t);
  end loop;
end;
$$;

-- La caja tiene una regla propia: el empleado anota ventas y gastos, pero solo
-- ve lo que él mismo anotó. Las utilidades del negocio las ve el dueño.
alter table public.movimientos_caja enable row level security;
revoke all on public.movimientos_caja from anon;
create policy "el dueño ve toda la caja; el empleado, lo suyo" on public.movimientos_caja
  for select to authenticated using (public.es_dueno(negocio_id) or (public.es_miembro(negocio_id) and creado_por = (select auth.uid())));
create policy "miembros anotan en la caja" on public.movimientos_caja
  for insert to authenticated with check (public.es_miembro(negocio_id) and creado_por = (select auth.uid()));
create policy "el dueño corrige la caja" on public.movimientos_caja
  for update to authenticated using (public.es_dueno(negocio_id)) with check (public.es_dueno(negocio_id));
create policy "el dueño borra de la caja" on public.movimientos_caja
  for delete to authenticated using (public.es_dueno(negocio_id));
