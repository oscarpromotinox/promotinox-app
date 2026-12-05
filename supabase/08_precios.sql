-- ============================================================
-- 08 — Listas de precios (Materia prima, Equipo, Fabricados)
-- Correr completo en Supabase → SQL Editor. Se puede correr más de una vez.
--
-- Reglas:
--   * Aquí SOLO se guarda PRECIO DE VENTA SIN IVA. Nunca costos.
--   * Cada partida trae su moneda (MXN o USD).
--   * Cualquier usuario con sesión puede LEER. Solo el administrador ESCRIBE.
-- ============================================================

-- 1. Tabla de partidas
create table if not exists precios (
  id          uuid primary key default gen_random_uuid(),
  lista       text not null check (lista in ('materia', 'equipo', 'fabricados')),
  categoria   text not null,
  descripcion text not null,
  medida      text,
  unidad      text,
  precio      numeric(12, 2) not null check (precio >= 0),
  moneda      text not null check (moneda in ('MXN', 'USD')),
  marca       text,
  modelo      text,
  notas       text,
  orden       int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists precios_lista_idx on precios (lista, orden);

-- 2. Fecha de actualización por lista
create table if not exists listas_precios (
  lista          text primary key check (lista in ('materia', 'equipo', 'fabricados')),
  actualizado_el timestamptz not null default now(),
  archivo        text,
  partidas       int not null default 0
);

-- 3. Seguridad: todos leen, solo admin escribe
alter table precios enable row level security;
alter table listas_precios enable row level security;

drop policy if exists "Precios: ver" on precios;
drop policy if exists "Precios: admin escribe" on precios;
create policy "Precios: ver" on precios for select to authenticated using (true);
create policy "Precios: admin escribe" on precios for all to authenticated
  using (es_admin()) with check (es_admin());

drop policy if exists "Listas: ver" on listas_precios;
drop policy if exists "Listas: admin escribe" on listas_precios;
create policy "Listas: ver" on listas_precios for select to authenticated using (true);
create policy "Listas: admin escribe" on listas_precios for all to authenticated
  using (es_admin()) with check (es_admin());

-- 4. Reemplazar una lista completa en un solo paso (todo o nada).
--    Si una partida falla, no se cambia nada y la lista anterior sigue intacta.
create or replace function reemplazar_lista_precios(p_lista text, p_archivo text, p_partidas jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  if not es_admin() then
    raise exception 'Solo el administrador puede cargar precios';
  end if;
  if p_lista not in ('materia', 'equipo', 'fabricados') then
    raise exception 'Lista no válida: %', p_lista;
  end if;
  if jsonb_typeof(p_partidas) <> 'array' or jsonb_array_length(p_partidas) = 0 then
    raise exception 'El archivo no trae partidas';
  end if;

  delete from precios where lista = p_lista;

  insert into precios (lista, categoria, descripcion, medida, unidad, precio, moneda, marca, modelo, notas, orden)
  select p_lista,
         trim(x->>'categoria'),
         trim(x->>'descripcion'),
         nullif(trim(x->>'medida'), ''),
         nullif(trim(x->>'unidad'), ''),
         (x->>'precio')::numeric,
         upper(trim(x->>'moneda')),
         nullif(trim(x->>'marca'), ''),
         nullif(trim(x->>'modelo'), ''),
         nullif(trim(x->>'notas'), ''),
         ord::int
  from jsonb_array_elements(p_partidas) with ordinality as t(x, ord);

  get diagnostics n = row_count;

  insert into listas_precios (lista, actualizado_el, archivo, partidas)
  values (p_lista, now(), p_archivo, n)
  on conflict (lista) do update
    set actualizado_el = excluded.actualizado_el,
        archivo        = excluded.archivo,
        partidas       = excluded.partidas;

  return n;
end;
$$;

grant execute on function reemplazar_lista_precios(text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';
