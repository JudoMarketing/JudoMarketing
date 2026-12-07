-- ============================================================
-- 0030: Se retira el programa de vendedores de la base
--
-- QUÉ HACE
--   El programa de vendedores se cerró en agosto de 2026 y el 7 de
--   diciembre Junior decidió borrar lo que quedaba de él en la base:
--     1. `handle_new_user` (el trigger que corre al crear una cuenta) deja de
--        crear un vendedor y de anotar aceptaciones de términos. Sigue
--        creando el perfil, con su correo, igual que antes. La cuenta
--        admin@judomarketing.net sigue naciendo admin; cualquier otra cuenta
--        nace como 'cliente' (antes nacía como 'vendedor').
--     2. Se quitan los triggers y las funciones de comisiones (0009) y de
--        bonos por referido (0010). Registrar un pago ya no dispara nada.
--     3. Se sueltan las llaves foráneas que apuntaban a `sellers`:
--          · sites.seller_id
--          · signed_contracts.seller_id
--          · payments.seller_id, solo si existe (ninguna migración la crea)
--        Las COLUMNAS se quedan, con sus datos (ver «Por qué» abajo).
--        También se quitan las políticas con las que un vendedor veía sus
--        sitios, sus pagos y sus contratos.
--     4. Se borran las tablas sellers, commissions, visits,
--        referral_bonuses y terms_acceptances (con sus políticas e índices)
--        y los tipos que solo ellas usaban: seller_status, commission_kind y
--        commission_status.
--     5. Bucket `avatars` (las selfies): se quitan sus políticas y queda
--        privado. Los archivos NO se borran desde aquí: ver «Las selfies».
--
-- QUÉ NO TOCA
--   · La tabla signed_contracts y sus filas: son contratos firmados por
--     clientes reales y se guardan. Solo pierde la llave hacia `sellers`
--     (sin eso no se puede borrar `sellers`) y las dos políticas del
--     vendedor. La de Administración ("admin: contratos") se queda.
--   · El bucket `contracts` ni ninguna de sus políticas. El portal sube los
--     documentos nuevos (0026) con la política "vendedor sube su contrato",
--     así que esa se queda aunque tenga nombre viejo.
--   · profiles, clients, sites, payments, payment_proofs (con su columna
--     referral_code), documents y todo lo demás.
--   · Las cuentas de los exvendedores en Authentication y sus perfiles.
--
-- POR QUÉ SE QUEDAN LAS COLUMNAS seller_id
--   Es lo más seguro. Soltar la llave basta para poder borrar `sellers`; la
--   columna sin llave no molesta a nadie y ningún código la lee. Borrarla
--   no tiene vuelta atrás: en signed_contracts es parte del contrato
--   firmado (quién lo firmó por Judo), y en sites es la historia de quién
--   vendió cada website. Si algún día sobran, se borran en otra migración.
--
-- ANTES DE CORRERLA (opcional)
--   Si quieres una copia de lo que se borra: Table Editor, abre sellers,
--   commissions, visits, referral_bonuses y terms_acceptances, y en cada
--   una «Export to CSV». Después de correrla ya no se puede.
--
-- CÓMO SE APLICA
--   SQL Editor de Supabase, proyecto de judomarketing.net
--   (ajsuskyeatgatbubctzl). Se pega entera y se corre. Va dentro de una
--   transacción: si algo falla, no cambia nada. Se puede correr más de una
--   vez sin romper nada.
--   Si se detiene con «Llave foránea inesperada», «Función inesperada» o
--   «cannot drop ... because other objects depend on them», la base tiene
--   algo que no está en las migraciones y que todavía usa estas tablas. No
--   cambió nada: se le pasa el mensaje entero a Vendito.
--   Probada antes de publicarla: 0001 a 0029 en una base de prueba con
--   vendedores, comisiones y contratos, la 0030 dos veces seguidas, y los
--   tres frenos (llave, función y vista inesperadas) sin cambiar nada.
--
-- LAS SELFIES (bucket avatars): se vacían y se borran a mano
--   Supabase no deja borrar archivos de Storage con SQL: borrar filas de
--   storage.objects solo quita el registro y deja el archivo guardado (y en
--   los proyectos nuevos lo bloquea). Por eso se hace desde el panel:
--     1. Storage, bucket `avatars`, menú «...» del bucket, «Empty bucket».
--     2. Mismo menú, «Delete bucket».
--   La consulta 4 de abajo comprueba que quedó vacío y borrado.
--
-- CÓMO SE COMPRUEBA: las consultas del final, una por una.
-- ============================================================

begin;

-- ── 0. Proyecto correcto ───────────────────────────────────────────
do $$
begin
  if to_regclass('public.sites') is null or to_regclass('public.profiles') is null then
    raise exception
      'Proyecto equivocado: aquí no existen las tablas "sites" y "profiles". Esta migración va en el proyecto de judomarketing.net (ajsuskyeatgatbubctzl). Cambia de proyecto arriba a la izquierda y vuelve a correrla.';
  end if;
end $$;

-- ── 1. Crear una cuenta ya no crea un vendedor ─────────────────────
-- Mismo perfil que antes (nombre, idioma y correo). Si el idioma que llega
-- no es es/en, queda 'es' en vez de hacer fallar el alta de la cuenta.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_full_name text := coalesce(new.raw_user_meta_data ->> 'full_name', 'Sin nombre');
  v_language text := coalesce(new.raw_user_meta_data ->> 'language', 'es');
begin
  if v_language not in ('es', 'en') then
    v_language := 'es';
  end if;

  if lower(new.email) = 'admin@judomarketing.net' then
    insert into public.profiles (id, role, full_name, language, email)
    values (new.id, 'admin', v_full_name, 'es', new.email);
    return new;
  end if;

  insert into public.profiles (id, role, full_name, language, email)
  values (new.id, 'cliente', v_full_name, v_language, new.email);

  return new;
end;
$$;

-- ── 2. Comisiones y bonos: triggers y funciones ────────────────────
drop trigger if exists trg_payment_commission on public.payments;
drop trigger if exists trg_payment_referral_bonus on public.payments;
drop trigger if exists trg_site_disable_void on public.sites;

drop function if exists public.create_commission_for_payment();
drop function if exists public.create_referral_bonus_for_payment();
drop function if exists public.void_commissions_on_disable();

-- Ninguna otra función de la base puede seguir nombrando estas tablas: si
-- quedara una, fallaría la próxima vez que alguien la llame.
do $$
declare
  v_funciones text;
begin
  select string_agg(n.nspname || '.' || p.proname, ', ')
    into v_funciones
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosrc ~* '\m(sellers|commissions|visits|referral_bonuses|terms_acceptances)\M';

  if v_funciones is not null then
    raise exception
      'Función inesperada que todavía usa las tablas de vendedores: %. No se cambió nada. Pásale este mensaje a Vendito.', v_funciones;
  end if;
end $$;

-- ── 3. Llaves foráneas hacia sellers y políticas del vendedor ──────
-- Solo se sueltan las tres llaves conocidas. Si aparece otra que apunte a
-- una de las tablas que se borran, se detiene todo sin cambiar nada.
do $$
declare
  v_borrar oid[] := array_remove(array[
    to_regclass('public.sellers')::oid,
    to_regclass('public.commissions')::oid,
    to_regclass('public.visits')::oid,
    to_regclass('public.referral_bonuses')::oid,
    to_regclass('public.terms_acceptances')::oid
  ], null);
  r record;
begin
  for r in
    select
      c.conname,
      c.conrelid,
      n.nspname as esquema,
      t.relname as tabla,
      c.confrelid::regclass::text as apunta_a,
      (
        select string_agg(a.attname, ',' order by a.attnum)
        from pg_attribute a
        where a.attrelid = c.conrelid and a.attnum = any (c.conkey)
      ) as columnas
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where c.contype = 'f'
      and c.confrelid = any (v_borrar)
      and not (c.conrelid = any (v_borrar))
  loop
    if r.esquema = 'public'
       and r.tabla in ('sites', 'signed_contracts', 'payments')
       and r.columnas = 'seller_id' then
      execute format('alter table %I.%I drop constraint %I', r.esquema, r.tabla, r.conname);
      raise notice 'Llave soltada: %.% (%), apuntaba a %', r.esquema, r.tabla, r.columnas, r.apunta_a;
    else
      raise exception
        'Llave foránea inesperada: %.% (%) apunta a %. No se cambió nada. Pásale este mensaje a Vendito.',
        r.esquema, r.tabla, r.columnas, r.apunta_a;
    end if;
  end loop;
end $$;

-- Lo que el vendedor veía de lo suyo (0004, 0009, 0020). Sin la llave hacia
-- sellers, "vendedor: crear contrato" dejaría a cualquier cuenta escribir
-- contratos: por eso se quita.
drop policy if exists "vendedor: sus sitios" on public.sites;
drop policy if exists "vendedor: pagos de sus sitios" on public.payments;
drop policy if exists "vendedor: crear contrato" on public.signed_contracts;
drop policy if exists "vendedor: ver sus contratos" on public.signed_contracts;

comment on column public.sites.seller_id is
  'Histórico: vendedor que vendió el website (programa de vendedores, retirado en 2026; la tabla sellers se borró en la 0030). Ningún código la usa.';

-- ── 4. Las tablas del programa ─────────────────────────────────────
-- Sin CASCADE: si algo que no está en las migraciones (una vista, otra
-- llave) todavía depende de ellas, Postgres se detiene y no cambia nada.
-- Sus políticas, índices y triggers se van con ellas.
drop table if exists
  public.referral_bonuses,
  public.commissions,
  public.visits,
  public.terms_acceptances,
  public.sellers;

-- Los tipos que solo usaban esas tablas. Si alguna otra cosa los usa, se
-- quedan (y se avisa) en vez de detener la migración.
do $$
declare
  v_tipo text;
begin
  foreach v_tipo in array array['commission_status', 'commission_kind', 'seller_status'] loop
    begin
      execute format('drop type if exists public.%I', v_tipo);
    exception when dependent_objects_still_exist then
      raise notice 'El tipo % se queda: otra cosa de la base todavía lo usa.', v_tipo;
    end;
  end loop;
end $$;

-- ── 5. Bucket avatars: cerrado y sin políticas ─────────────────────
-- Vaciarlo y borrarlo se hace a mano (ver la cabecera, «Las selfies»).
update storage.buckets set public = false where id = 'avatars';
drop policy if exists "vendedor sube su propia foto" on storage.objects;
drop policy if exists "vendedor actualiza su propia foto" on storage.objects;
drop policy if exists "avatars son públicos para leer" on storage.objects;

commit;

-- ============================================================
-- COMPROBACIONES (después de correrla; se pega una a la vez)
-- ============================================================
--
-- 1. Las tablas y los tipos ya no existen. Tiene que dar todo null:
-- select to_regclass('public.sellers')           as sellers,
--        to_regclass('public.commissions')       as commissions,
--        to_regclass('public.visits')            as visits,
--        to_regclass('public.referral_bonuses')  as referral_bonuses,
--        to_regclass('public.terms_acceptances') as terms_acceptances,
--        to_regtype('public.commission_status') as commission_status,
--        to_regtype('public.commission_kind')   as commission_kind,
--        to_regtype('public.seller_status')     as seller_status;
--
-- 2. Los contratos firmados siguen todos ahí. Tiene que dar el mismo número
--    que antes de correrla:
-- select count(*) as contratos_firmados from public.signed_contracts;
--
-- 3. A payments y sites no les queda ningún trigger de comisiones. Tiene que
--    salir solo sitios_accesos_iniciales y sitios_bitacora_estado (de sites):
-- select c.relname as tabla, t.tgname as trigger_
-- from pg_trigger t join pg_class c on c.oid = t.tgrelid
-- where c.relname in ('payments', 'sites') and not t.tgisinternal
-- order by 1, 2;
--
-- 4. Las selfies (después de vaciar y borrar el bucket a mano). Tiene que
--    dar 0 y 0:
-- select (select count(*) from storage.objects where bucket_id = 'avatars') as archivos,
--        (select count(*) from storage.buckets where id = 'avatars')        as bucket;
--
-- 5. Crear un usuario sigue funcionando. Lo más seguro es desde el panel:
--    Authentication, Users, «Add user», «Create new user», con un correo de
--    prueba (por ejemplo prueba-0030@judomarketing.net) y una contraseña
--    cualquiera. Tiene que crearse sin error, y esta consulta tiene que
--    mostrar su perfil con role = 'cliente':
-- select id, role, full_name, language, email
-- from public.profiles where email = 'prueba-0030@judomarketing.net';
--    Después se borra el usuario de prueba desde el mismo panel (su perfil
--    se borra solo).
--
--    Lo mismo sin dejar rastro, desde el SQL Editor (se deshace al final):
-- begin;
-- insert into auth.users (id, email, raw_user_meta_data)
-- values (gen_random_uuid(), 'prueba-0030@judomarketing.net', '{"full_name": "Prueba 0030"}');
-- select role, full_name, language, email
-- from public.profiles where email = 'prueba-0030@judomarketing.net';
-- rollback;
--
-- 6. Registrar un pago sigue funcionando (se deshace al final). Tiene que
--    devolver la fila del pago, sin error:
-- begin;
-- insert into public.payments (site_id, amount, method, notes)
-- select id, 1, 'manual', 'prueba 0030' from public.sites order by created_at limit 1
-- returning id, site_id, amount, method;
-- rollback;
--
--    Y en el portal: /admin abre, la lista de websites y la de pagos cargan,
--    y un contrato del programa anterior se abre (el PDF sale del bucket
--    contracts).
