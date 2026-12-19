-- ============================================================
-- 0033: Plan Citas (Junior, 19 de diciembre de 2026; docs/CITAS.md)
--
-- Los pedidos del website de citas con diseño $0 y hosting $60/mes:
-- el cuestionario de /citas/pedido, el estado del pago en Stripe, el
-- borrador, los cambios usados (0 a 3) y la aprobación.
--
-- Nadie lee ni escribe esta tabla desde afuera: el cuestionario la llena por
-- el servidor (/api/citas/pedido, con la llave de servicio) y el portal la
-- lee con la sesión de admin. Trae correos, teléfonos y datos del negocio.
--
-- Y el bucket privado «citas-archivos» para el logo y las fotos. El
-- navegador sube con un permiso de un solo uso que da el servidor
-- (/api/citas/subir); solo Administración puede leerlos.
--
-- Se puede correr más de una vez sin romper nada.
-- ============================================================

do $$
begin
  if to_regclass('public.sites') is null then
    raise exception
      'Proyecto equivocado: aquí no existe la tabla "sites". Esta migración va en el proyecto de judomarketing.net (ajsuskyeatgatbubctzl). Cambia de proyecto arriba a la izquierda y vuelve a correrla.';
  end if;
end $$;

create table if not exists public.citas_pedidos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  locale text not null default 'es' check (locale in ('es', 'en')),

  -- Lo que se busca rápido; el cuestionario entero va en `datos`
  business_name text not null check (char_length(business_name) between 2 and 120),
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  contact_email text not null check (contact_email like '%_@_%._%'),
  contact_phone text,
  tiene_dominio boolean not null,
  dominio text,
  datos jsonb not null default '{}'::jsonb,
  archivos text[] not null default '{}',

  -- nuevo → listo (tarjeta guardada / pagó $20) → borrador_enviado →
  -- aprobando (candado de unos segundos) → aprobado. tarjeta_rechazada si
  -- la tarjeta no pasó al aprobar; descartado a mano.
  estado text not null default 'nuevo'
    check (estado in ('nuevo', 'listo', 'borrador_enviado', 'aprobando', 'aprobado', 'tarjeta_rechazada', 'descartado')),

  -- Stripe
  pago_hoy_cents integer not null default 0,
  stripe_customer text,
  stripe_checkout text,
  stripe_payment_method text,
  stripe_subscription text,
  pagado_at timestamptz,

  -- El borrador y la aprobación
  borrador_url text,
  borrador_enviado_at timestamptz,
  cambios_usados integer not null default 0 check (cambios_usados between 0 and 10),
  aprobado_at timestamptz,
  aprobado_por text check (aprobado_por is null or aprobado_por in ('cliente', 'admin')),
  aprobando_desde timestamptz,

  -- El website del portal (pestaña Websites) donde vive, para el apagado
  site_id uuid references public.sites (id) on delete set null,
  notas text
);

create index if not exists citas_pedidos_por_fecha on public.citas_pedidos (created_at desc);
create index if not exists citas_pedidos_por_estado on public.citas_pedidos (estado);
create index if not exists citas_pedidos_por_cliente on public.citas_pedidos (stripe_customer) where stripe_customer is not null;

alter table public.citas_pedidos enable row level security;

-- Solo Administración (el servidor usa la llave de servicio, que no pasa por RLS)
drop policy if exists "admin: pedidos de citas" on public.citas_pedidos;
create policy "admin: pedidos de citas" on public.citas_pedidos
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── Bucket del logo y las fotos ──────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'citas-archivos', 'citas-archivos', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Sin política de insert para anon: el navegador sube solo con el permiso
-- firmado que da /api/citas/subir. Administración lee (enlaces firmados en
-- el portal).
drop policy if exists "admin: leer archivos de citas" on storage.objects;
create policy "admin: leer archivos de citas" on storage.objects
  for select to authenticated
  using (bucket_id = 'citas-archivos' and public.is_admin());

-- Comprobación: debe devolver la tabla y el bucket.
-- select to_regclass('public.citas_pedidos'), (select id from storage.buckets where id = 'citas-archivos');
