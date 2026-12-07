-- ============================================================
-- 0031: Se borran las cuentas de los exvendedores
--
-- QUÉ HACE
--   Junior decidió el 7 de diciembre de 2026 borrar también las cuentas de
--   los exvendedores, no solo sus tablas (0030). Esta migración borra de
--   Authentication (auth.users) las cuentas cuyo perfil tiene
--   role = 'vendedor'. Su perfil (profiles) se borra solo, en cascada, y
--   con él su nombre, correo, teléfono y foto.
--
-- A QUIÉN NO TOCA, NUNCA
--   · admin@judomarketing.net, aunque su perfil dijera 'vendedor'.
--   · Ninguna cuenta con role 'admin' o 'cliente'.
--   · Una cuenta 'vendedor' que esté ligada a un cliente (clients.profile_id).
--     Esa persona es cliente en la práctica (por ejemplo, la cuenta personal
--     de Junior, ligada a sus websites en la 0015): se deja y se avisa.
--
-- QUÉ PASA CON LO QUE LAS CUENTAS DEJARON ESCRITO
--   Ninguna fila de datos que se queda se borra. Se revisan todas las llaves
--   foráneas que apuntan a auth.users o a profiles, en las migraciones y en
--   la base de verdad (pg_constraint), al momento de correrla:
--   · signed_contracts.seller_id: ya no tiene llave (la soltó la 0030). Los
--     contratos se quedan enteros, con el id de quien firmó como historia.
--   · payments.recorded_by, audit_log.actor y site_events.actor: si alguna
--     fila apunta a una cuenta que se borra, esa referencia queda en NULL.
--     El pago, el registro y el evento se quedan; solo se pierde «quién lo
--     anotó». Sin esto Postgres no dejaría borrar la cuenta.
--   · documents.created_by y guest_seats.granted_by: ya estaban hechas para
--     quedar en NULL solas (on delete set null).
--   · storage.objects.owner (si el proyecto todavía tiene esa llave): queda
--     en NULL. Los archivos no se tocan, y el portal los abre por carpeta y
--     por ser admin, no por dueño.
--   · Las tablas internas de Authentication (sesiones, identidades) se
--     borran con la cuenta: son la cuenta misma.
--   · Cualquier otra llave que tenga filas de esas cuentas detiene todo
--     con «Llave inesperada» y no cambia nada.
--   Al final la migración cuenta los contratos firmados, los pagos y las
--   cuentas admin y cliente. Si alguno cambió, se detiene y no cambia nada.
--
-- CÓMO SE APLICA
--   1. Después de la 0030 (si no está aplicada, esta se detiene).
--   2. Opcional: corre la consulta «ANTES» de abajo y guarda el resultado.
--      Es la lista de las cuentas que se van a borrar y los números que
--      tienen que quedar iguales.
--   3. SQL Editor de Supabase, proyecto de judomarketing.net
--      (ajsuskyeatgatbubctzl). Se pega entera y se corre. Va dentro de una
--      transacción: si algo falla, no cambia nada. Se puede correr más de
--      una vez: la segunda ya no encuentra a nadie que borrar.
--   Borrar una cuenta no tiene vuelta atrás.
--
-- CÓMO SE COMPRUEBA: las consultas del final.
-- ============================================================

begin;

-- ── 0. Proyecto correcto y 0030 aplicada ───────────────────────────
do $$
begin
  if to_regclass('public.sites') is null or to_regclass('public.profiles') is null then
    raise exception
      'Proyecto equivocado: aquí no existen las tablas "sites" y "profiles". Esta migración va en el proyecto de judomarketing.net (ajsuskyeatgatbubctzl).';
  end if;
  if to_regclass('public.sellers') is not null then
    raise exception
      'Falta aplicar la 0030 (0030_retira_vendedores.sql): la tabla "sellers" todavía existe. Corre primero la 0030 y después esta.';
  end if;
end $$;

-- ── 1. Quiénes se borran, y los números que no pueden cambiar ──────
create temp table cuentas_a_borrar on commit drop as
select u.id, u.email
from auth.users u
join public.profiles p on p.id = u.id
where p.role = 'vendedor'
  and lower(coalesce(u.email, '')) <> 'admin@judomarketing.net'
  and lower(coalesce(p.email, '')) <> 'admin@judomarketing.net'
  and not exists (select 1 from public.clients c where c.profile_id = p.id);

create temp table conteo_antes on commit drop as
select
  (select count(*) from public.signed_contracts) as contratos,
  (select count(*) from public.payments) as pagos,
  (select count(*) from public.profiles where role in ('admin', 'cliente')) as admin_y_clientes,
  (select count(*) from public.profiles where role = 'admin') as admins;

do $$
declare
  v_ligadas text;
begin
  raise notice 'Cuentas de vendedor que se borran: %', (select count(*) from cuentas_a_borrar);

  select string_agg(coalesce(u.email, p.id::text), ', ')
    into v_ligadas
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.role = 'vendedor'
    and p.id not in (select id from cuentas_a_borrar);

  if v_ligadas is not null then
    raise notice 'Se dejan (admin o ligadas a un cliente): %', v_ligadas;
  end if;
end $$;

-- ── 2. Revisar cada llave que apunta a auth.users o a profiles ─────
do $$
declare
  r record;
  v_filas bigint;
  v_puede_null boolean;
  v_a_null constant text[] := array[
    'public.payments.recorded_by',
    'public.audit_log.actor',
    'public.site_events.actor',
    'storage.objects.owner'
  ];
begin
  for r in
    select
      c.conname,
      c.confdeltype,
      n.nspname as esquema,
      t.relname as tabla,
      c.confrelid::regclass::text as apunta_a,
      array_length(c.conkey, 1) as n_columnas,
      a.attname as columna,
      a.attnotnull as no_nula
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f'
      and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
  loop
    -- El perfil se va con su cuenta, y las tablas internas de Authentication
    -- (sesiones, identidades) son parte de la cuenta.
    if (r.esquema = 'public' and r.tabla = 'profiles' and r.columna = 'id')
       or r.esquema = 'auth' then
      continue;
    end if;

    if r.n_columnas <> 1 then
      raise exception
        'Llave inesperada de varias columnas: %.% (%) apunta a %. No se cambió nada. Pásale este mensaje a Vendito.',
        r.esquema, r.tabla, r.conname, r.apunta_a;
    end if;

    execute format(
      'select count(*) from %I.%I where %I in (select id from cuentas_a_borrar)',
      r.esquema, r.tabla, r.columna
    ) into v_filas;

    if v_filas = 0 then
      continue;
    end if;

    -- Postgres ya la deja en NULL (o en su valor por defecto) solo.
    if r.confdeltype in ('n', 'd') then
      raise notice '%.%.%: % fila(s) quedan en NULL solas.', r.esquema, r.tabla, r.columna, v_filas;
      continue;
    end if;

    v_puede_null := (r.esquema || '.' || r.tabla || '.' || r.columna) = any (v_a_null)
                    and not r.no_nula;

    if v_puede_null then
      execute format(
        'update %I.%I set %I = null where %I in (select id from cuentas_a_borrar)',
        r.esquema, r.tabla, r.columna, r.columna
      );
      raise notice '%.%.%: % fila(s) se quedan, con esa referencia en NULL.', r.esquema, r.tabla, r.columna, v_filas;
    else
      raise exception
        'Llave inesperada: %.%.% tiene % fila(s) de cuentas de vendedor, y borrar las cuentas % esas filas. No se cambió nada. Pásale este mensaje a Vendito.',
        r.esquema, r.tabla, r.columna, v_filas,
        case when r.confdeltype = 'c' then 'borraría' else 'quedaría bloqueado por' end;
    end if;
  end loop;
end $$;

-- ── 3. Borrar las cuentas (su perfil se va en cascada) ─────────────
delete from auth.users where id in (select id from cuentas_a_borrar);

-- ── 4. Nada de lo que se queda cambió ──────────────────────────────
do $$
declare
  a conteo_antes%rowtype;
begin
  select * into a from conteo_antes;
  if (select count(*) from public.signed_contracts) <> a.contratos
     or (select count(*) from public.payments) <> a.pagos
     or (select count(*) from public.profiles where role in ('admin', 'cliente')) <> a.admin_y_clientes
     or (select count(*) from public.profiles where role = 'admin') <> a.admins then
    raise exception
      'Algo que se queda cambió de número (contratos, pagos o cuentas admin y cliente). No se cambió nada. Pásale este mensaje a Vendito.';
  end if;
  raise notice 'Comprobado: % contratos firmados, % pagos y % cuentas admin y cliente, igual que antes.',
    a.contratos, a.pagos, a.admin_y_clientes;
end $$;

commit;

-- ============================================================
-- ANTES (opcional, antes de correrla): quiénes se borran y los números
-- ============================================================
-- select u.email, p.full_name, u.created_at
-- from public.profiles p join auth.users u on u.id = p.id
-- where p.role = 'vendedor'
--   and lower(coalesce(u.email, '')) <> 'admin@judomarketing.net'
--   and not exists (select 1 from public.clients c where c.profile_id = p.id)
-- order by u.created_at;
--
-- select (select count(*) from public.signed_contracts) as contratos_firmados,
--        (select count(*) from public.payments)         as pagos,
--        (select count(*) from public.profiles where role = 'vendedor') as cuentas_vendedor,
--        (select count(*) from public.profiles where role in ('admin', 'cliente')) as admin_y_clientes;
--
-- ============================================================
-- COMPROBACIONES (después de correrla; se pega una a la vez)
-- ============================================================
--
-- 1. Los mismos números de «ANTES». contratos_firmados, pagos y
--    admin_y_clientes iguales; cuentas_vendedor en 0 (o solo las que el
--    aviso dijo que se dejaban por estar ligadas a un cliente):
-- select (select count(*) from public.signed_contracts) as contratos_firmados,
--        (select count(*) from public.payments)         as pagos,
--        (select count(*) from public.profiles where role = 'vendedor') as cuentas_vendedor,
--        (select count(*) from public.profiles where role in ('admin', 'cliente')) as admin_y_clientes;
--
-- 2. El admin sigue. Tiene que salir una fila con role = 'admin':
-- select u.email, p.role
-- from auth.users u join public.profiles p on p.id = u.id
-- where lower(u.email) = 'admin@judomarketing.net';
--
-- 3. En el portal: /admin abre con la cuenta de siempre, y la lista de
--    websites, la de pagos y los contratos del programa anterior cargan.
