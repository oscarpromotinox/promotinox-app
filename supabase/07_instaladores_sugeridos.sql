-- ============================================================
-- 07 — Sugerencias de nombres de instaladores (ya usados en la sucursal)
-- Se puede correr más de una vez.
-- ============================================================

create or replace function nombres_instaladores()
returns setof text language sql security definer stable set search_path = public as $$
  select distinct trim(n)
  from proyectos,
       regexp_split_to_table(coalesce(instaladores, ''), '\s*(,|/|&|\sy\s)\s*') as n
  where trim(n) <> ''
    and (es_admin() or sucursal = (select sucursal from profiles where id = auth.uid()))
  order by 1;
$$;

grant execute on function nombres_instaladores() to authenticated;

notify pgrst, 'reload schema';
