-- ============================================================
-- 0029: Seguridad (CEREBRO, sección 9: los 23 ataques)
-- Se aplica en el SQL Editor de Supabase, entera. Se puede correr más de
-- una vez sin romper nada.
--
-- 1. El bucket `avatars` deja de ser público. Guardaba las selfies del
--    programa de vendedores, que se retiró en agosto de 2026; ningún código
--    del sitio las lee. Las fotos no se borran: solo dejan de verse desde
--    afuera. Se borran a mano si Junior lo decide.
-- 2. La tabla `limites` y la función `limite_golpe`: el límite por IP que
--    comparten todas las instancias del sitio (src/lib/limite.ts). Sin esta
--    migración el sitio sigue funcionando con el conteo en memoria.
-- ============================================================

-- ── 1. avatars privado ──────────────────────────────────────────────
update storage.buckets set public = false where id = 'avatars';
drop policy if exists "avatars son públicos para leer" on storage.objects;

-- ── 2. Límite compartido ────────────────────────────────────────────
create table if not exists public.limites (
  clave   text        not null,
  ventana timestamptz not null,
  golpes  integer     not null default 0,
  primary key (clave, ventana)
);

-- Solo la llave de servicio la toca: RLS encendido y sin políticas.
alter table public.limites enable row level security;
revoke all on public.limites from anon, authenticated;

create or replace function public.limite_golpe(p_clave text, p_ventana integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inicio timestamptz;
  v_golpes integer;
begin
  -- Ventana fija: todos los golpes de la misma ventana caen en la misma fila.
  v_inicio := to_timestamp(floor(extract(epoch from now()) / greatest(p_ventana, 1)) * greatest(p_ventana, 1));

  insert into public.limites as l (clave, ventana, golpes)
  values (p_clave, v_inicio, 1)
  on conflict (clave, ventana) do update set golpes = l.golpes + 1
  returning golpes into v_golpes;

  -- Limpieza de vez en cuando: lo de hace más de un día ya no cuenta.
  if random() < 0.01 then
    delete from public.limites where ventana < now() - interval '1 day';
  end if;

  return v_golpes;
end;
$$;

revoke all on function public.limite_golpe(text, integer) from public, anon, authenticated;
grant execute on function public.limite_golpe(text, integer) to service_role;
