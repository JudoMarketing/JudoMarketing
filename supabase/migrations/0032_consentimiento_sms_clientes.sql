-- ============================================================
-- 0032: Consentimiento de SMS de los clientes (avisos de cuenta)
--
-- POR QUÉ
--   Auditoría de Twilio, 10 de diciembre de 2026. El último aviso de cobro
--   por texto (src/lib/cobros.ts) salía a clientes que nunca marcaron una
--   casilla. Twilio y las operadoras exigen una casilla aparte, desmarcada y
--   opcional, y poder demostrar quién la marcó, cuándo, desde dónde y con qué
--   texto. Esta tabla es esa prueba.
--
-- QUÉ HACE
--   Crea `sms_consents`: una fila por cada vez que alguien marca (o deja sin
--   marcar) la casilla «Text me about my account» en /acepto, el intake o
--   /sms. Es append-only: no se edita ni se borra (un trigger lo impide,
--   también para la llave de servicio). El estado actual de un cliente es su
--   fila más nueva. Una copia de ese estado va en la metadata del cliente de
--   Stripe (sms_consent…), que es lo que lee cobros.ts primero.
--
--   Solo la llave de servicio escribe y lee (RLS encendido, sin políticas
--   para anon ni authenticated). La escribe /api/consentimiento-sms y
--   /api/acepto; la lee cobros.ts.
--
-- CÓMO SE APLICA
--   SQL Editor de Supabase, proyecto de judomarketing.net
--   (ajsuskyeatgatbubctzl). Se pega entera y se corre. Se puede correr más
--   de una vez sin romper nada. Sin esta migración la casilla da «No se pudo
--   guardar» y cobros.ts sigue sin mandar textos (nadie tiene consentimiento).
--
-- SI ALGUIEN PIDE BORRAR SUS DATOS
--   Los registros de consentimiento se guardan como prueba (las operadoras
--   piden poder mostrarlos). Si hay que borrar uno por ley, en el SQL Editor:
--     alter table public.sms_consents disable trigger sms_consents_solo_agregar;
--     delete from public.sms_consents where email = '…';
--     alter table public.sms_consents enable trigger sms_consents_solo_agregar;
--
-- CÓMO SE COMPRUEBA: las consultas del final.
-- ============================================================

do $$
begin
  if to_regclass('public.documents') is null or to_regclass('public.client_intake') is null then
    raise exception
      'Proyecto equivocado: aquí no existen las tablas "documents" y "client_intake". Esta migración va en el proyecto de judomarketing.net (ajsuskyeatgatbubctzl).';
  end if;
end $$;

create table if not exists public.sms_consents (
  id                 uuid        primary key default gen_random_uuid(),
  created_at         timestamptz not null default now(),
  consent            boolean     not null,
  phone              text,
  email              text        not null,
  name               text,
  stripe_customer_id text,
  document_code      text,
  source             text        not null check (source in ('acepto', 'intake', 'confirmar')),
  text_version       text        not null,
  locale             text        not null check (locale in ('es', 'en')),
  ip                 text,
  user_agent         text,
  -- Un «sí» siempre trae el teléfono al que se puede escribir.
  constraint sms_consents_si_con_telefono check (not consent or phone is not null)
);

comment on table public.sms_consents is
  'Consentimiento de SMS de los clientes (casilla «Text me about my account»). Append-only: el estado actual es la fila más nueva por stripe_customer_id o email. Ver docs/SMS-CONSENTIMIENTO.md.';
comment on column public.sms_consents.text_version is
  'VERSION_TEXTO de src/lib/consentimiento-sms.ts: qué texto exacto vio la persona.';
comment on column public.sms_consents.source is
  'acepto: /acepto/[code] · intake: formulario de arranque · confirmar: /sms (clientes que ya firmaron).';

create index if not exists sms_consents_por_cliente_stripe
  on public.sms_consents (stripe_customer_id, created_at desc);
create index if not exists sms_consents_por_correo
  on public.sms_consents (email, created_at desc);

-- Solo la llave de servicio: RLS encendido y sin políticas.
alter table public.sms_consents enable row level security;
revoke all on public.sms_consents from anon, authenticated;

-- Append-only: nadie edita ni borra una prueba, tampoco la llave de servicio.
create or replace function public.sms_consents_solo_agregar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'sms_consents es solo para agregar: no se edita ni se borra (ver la cabecera de la migración 0032).';
end;
$$;

drop trigger if exists sms_consents_solo_agregar on public.sms_consents;
create trigger sms_consents_solo_agregar
  before update or delete on public.sms_consents
  for each row execute function public.sms_consents_solo_agregar();

-- ── Comprobación ────────────────────────────────────────────────────
-- 1. La tabla existe, con RLS y sin políticas:
--      select relrowsecurity from pg_class where oid = 'public.sms_consents'::regclass;  -- true
--      select count(*) from pg_policies where tablename = 'sms_consents';               -- 0
-- 2. El estado actual de un cliente:
--      select consent, phone, source, created_at from public.sms_consents
--      where email = 'cliente@ejemplo.com' order by created_at desc limit 1;
