-- ============================================================
-- 0034: Firmas de clientes desde un solo enlace (docs/FIRMAR.md)
--
-- Junior, 27 de diciembre de 2026: un enlace para mandar a los clientes, donde
-- ponen su empresa y su nombre, leen cada documento hasta el final, lo aceptan
-- y lo firman; el BAA de HIPAA solo si manejan información de salud. Todo
-- queda guardado en el portal.
--
-- Cada fila es el expediente de un cliente: sus datos, la copia exacta de lo
-- que firmó (con su huella SHA-256), su firma, las horas, la IP y el PDF.
--
-- Nadie lee ni escribe esta tabla desde afuera: la página la llena por el
-- servidor (/api/firmar, con la llave de servicio) y el portal la lee con la
-- sesión de admin. Lo firmado no se puede cambiar ni borrar: lo impide un
-- trigger, también con la llave de servicio.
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

create table if not exists public.firmas_clientes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Va en el PDF y, en los enlaces preparados, en la dirección. Largo y
  -- aleatorio a propósito: el enlace no lleva contraseña.
  codigo text not null unique check (codigo ~ '^JF-[A-Z2-9]{12}$'),

  -- preparado: enlace creado en el portal, sin abrir
  -- en_proceso: el cliente empezó
  -- firmado: el cliente firmó todo y falta que Judo Marketing contrafirme el BAA
  -- completo: no falta nada
  estado text not null default 'en_proceso'
    check (estado in ('preparado', 'en_proceso', 'firmado', 'completo')),
  locale text not null default 'es' check (locale in ('es', 'en')),

  empresa text check (char_length(empresa) between 2 and 160),
  nombre text check (char_length(nombre) between 3 and 120),
  cargo text check (char_length(cargo) between 2 and 80),
  correo text check (correo like '%_@_%._%'),
  telefono text,
  website text,
  hipaa boolean,

  -- Plan, precio, cuota y plazo que fijó Junior al preparar el enlace
  terminos jsonb not null default '{}'::jsonb,
  -- La copia exacta de los documentos que vio el cliente, y por documento:
  -- su huella, cuándo lo abrió y cuándo lo firmó
  documentos jsonb not null default '[]'::jsonb,
  registro jsonb not null default '[]'::jsonb,
  -- La firma dibujada o escrita (PNG en base64)
  firma_png text,

  -- La llave de la sesión de firma, resumida. Sin ella nadie sigue una firma ajena.
  clave_hash text,
  consentimiento_at timestamptz,
  ip text,
  navegador text,

  firmado_at timestamptz,
  baa_judo_at timestamptz,
  baa_judo_por text,
  pdf_path text,
  correo_error text,
  created_by uuid references auth.users(id) on delete set null
);

create index if not exists firmas_clientes_por_fecha on public.firmas_clientes (created_at desc);
create index if not exists firmas_clientes_por_correo on public.firmas_clientes (lower(correo));

alter table public.firmas_clientes enable row level security;

drop policy if exists "admin: firmas de clientes" on public.firmas_clientes;
create policy "admin: firmas de clientes" on public.firmas_clientes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.firmas_clientes from anon;

-- Lo firmado queda como está. Después de la firma solo se puede anotar la
-- contrafirma del BAA, el PDF y si el correo salió.
create or replace function public.firmas_clientes_protege()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.estado in ('firmado', 'completo') then
      raise exception 'Este expediente ya está firmado y no se borra.';
    end if;
    return old;
  end if;

  if old.estado in ('firmado', 'completo') then
    if new.codigo is distinct from old.codigo
      or new.locale is distinct from old.locale
      or new.empresa is distinct from old.empresa
      or new.nombre is distinct from old.nombre
      or new.cargo is distinct from old.cargo
      or new.correo is distinct from old.correo
      or new.telefono is distinct from old.telefono
      or new.website is distinct from old.website
      or new.hipaa is distinct from old.hipaa
      or new.terminos is distinct from old.terminos
      or new.documentos is distinct from old.documentos
      or new.registro is distinct from old.registro
      or new.firma_png is distinct from old.firma_png
      or new.consentimiento_at is distinct from old.consentimiento_at
      or new.ip is distinct from old.ip
      or new.navegador is distinct from old.navegador
      or new.firmado_at is distinct from old.firmado_at
      or new.created_at is distinct from old.created_at
      or (old.baa_judo_at is not null and new.baa_judo_at is distinct from old.baa_judo_at)
      or (old.baa_judo_por is not null and new.baa_judo_por is distinct from old.baa_judo_por)
      or new.estado not in ('firmado', 'completo')
      or (old.estado = 'completo' and new.estado <> 'completo')
    then
      raise exception 'Este expediente ya está firmado y no se cambia.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists firmas_clientes_protege on public.firmas_clientes;
create trigger firmas_clientes_protege
  before update or delete on public.firmas_clientes
  for each row execute function public.firmas_clientes_protege();

-- El PDF vive en el bucket privado «contracts», carpeta «clientes». Lo sube el
-- servidor; el portal lo reemplaza al contrafirmar el BAA.
drop policy if exists "admin: expedientes de clientes" on storage.objects;
create policy "admin: expedientes de clientes" on storage.objects
  for all to authenticated
  using (bucket_id = 'contracts' and (storage.foldername(name))[1] = 'clientes' and public.is_admin())
  with check (bucket_id = 'contracts' and (storage.foldername(name))[1] = 'clientes' and public.is_admin());

comment on table public.firmas_clientes is
  'Expedientes firmados por los clientes desde /firmar: política, contrato, acceso y protección de datos, y BAA si aplica. Lo firmado no se cambia ni se borra.';

-- Para comprobar: tiene que salir una fila que diga «lista».
select 'firmas_clientes lista' as resultado
where to_regclass('public.firmas_clientes') is not null;
