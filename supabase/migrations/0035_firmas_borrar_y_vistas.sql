-- ============================================================
-- 0035: Borrar expedientes firmados y saber cuáles son nuevos (docs/FIRMAR.md)
--
-- Junior, 27 de diciembre de 2026: «permiteme borrar» y «en documentos no me
-- salió la notificación».
--
-- 1. Lo firmado se puede borrar, pero solo con la sesión de admin del portal.
--    La llave de servicio (el sitio, un chat) sigue sin poder. Cambiar lo
--    firmado sigue prohibido para todos.
-- 2. visto_at: cuándo vio Junior esa firma en el portal. Vacío = es nueva, y
--    sale en el contador de la pestaña Documentos.
--
-- Va después de la 0034. Se puede correr más de una vez sin romper nada.
-- ============================================================

do $$
begin
  if to_regclass('public.firmas_clientes') is null then
    raise exception 'Falta la tabla firmas_clientes. Corre primero la 0034, en el proyecto de judomarketing.net (ajsuskyeatgatbubctzl).';
  end if;
end $$;

alter table public.firmas_clientes add column if not exists visto_at timestamptz;

create or replace function public.firmas_clientes_protege()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.estado in ('firmado', 'completo') and not public.is_admin() then
      raise exception 'Este expediente ya está firmado: solo se borra desde el portal.';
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

-- Para comprobar: tiene que salir una fila que diga «lista».
select 'borrar y avisos: lista' as resultado
where exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'firmas_clientes' and column_name = 'visto_at'
);
