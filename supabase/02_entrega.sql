-- ============================================================
-- 02 — Flujo de entrega, bloqueo y fotos
-- Correr completo en Supabase → SQL Editor
-- ============================================================

-- 1. Columnas nuevas
alter table proyectos add column if not exists fecha_apertura date not null default ((now() at time zone 'America/Tijuana')::date);
alter table proyectos add column if not exists email_cliente text;

-- 2. Reglas de fechas y datos de entrega (hora de Tijuana)
create or replace function validar_proyecto()
returns trigger language plpgsql as $$
declare
  hoy date := (now() at time zone 'America/Tijuana')::date;
begin
  if new.fecha_apertura > hoy then
    raise exception 'La fecha de apertura no puede ser futura';
  end if;
  if new.fecha_entrega is not null and new.fecha_entrega > hoy then
    raise exception 'La fecha de entrega no puede ser futura';
  end if;
  if new.fecha_entrega is not null and new.fecha_entrega < new.fecha_apertura then
    raise exception 'La fecha de entrega no puede ser anterior a la apertura';
  end if;
  if new.estatus = 'Entregado' then
    if new.autorizo_entrega is null or new.email_cliente is null or new.fecha_entrega is null then
      raise exception 'Faltan datos de entrega';
    end if;
    if not exists (select 1 from firmas where proyecto_id = new.id) then
      raise exception 'Falta la firma del cliente';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proyectos_validar on proyectos;
create trigger proyectos_validar
  before insert or update on proyectos
  for each row execute procedure validar_proyecto();

-- 3. Función de apoyo: ¿el usuario actual es admin?
create or replace function es_admin()
returns boolean language sql security definer stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'administrador');
$$;

-- 4. Políticas de proyectos (se borran todas y se recrean)
drop policy if exists "Proyectos: admin ve todo" on proyectos;
drop policy if exists "Proyectos: vendedor ve los suyos" on proyectos;
drop policy if exists "Proyectos: select admin" on proyectos;
drop policy if exists "Proyectos: select vendedor" on proyectos;
drop policy if exists "Proyectos: insert" on proyectos;
drop policy if exists "Proyectos: update admin" on proyectos;
drop policy if exists "Proyectos: update vendedor" on proyectos;
drop policy if exists "Proyectos: delete admin" on proyectos;
drop policy if exists "Proyectos: ver" on proyectos;
drop policy if exists "Proyectos: crear" on proyectos;
drop policy if exists "Proyectos: editar" on proyectos;
drop policy if exists "Proyectos: borrar admin" on proyectos;

create policy "Proyectos: ver" on proyectos for select
  using (es_admin() or vendedor_id = auth.uid());

create policy "Proyectos: crear" on proyectos for insert
  with check (vendedor_id = auth.uid());

-- Vendedor solo edita lo suyo y mientras NO esté entregado
create policy "Proyectos: editar" on proyectos for update
  using (es_admin() or (vendedor_id = auth.uid() and estatus <> 'Entregado'))
  with check (es_admin() or vendedor_id = auth.uid());

create policy "Proyectos: borrar admin" on proyectos for delete
  using (es_admin());

-- 5. Políticas de fotos: vendedor agrega, nunca borra
drop policy if exists "Fotos: via proyecto" on fotos;
drop policy if exists "Fotos: ver" on fotos;
drop policy if exists "Fotos: agregar" on fotos;
drop policy if exists "Fotos: borrar admin" on fotos;

create policy "Fotos: ver" on fotos for select
  using (es_admin() or exists (select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid()));

create policy "Fotos: agregar" on fotos for insert
  with check (es_admin() or exists (select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid()));

create policy "Fotos: borrar admin" on fotos for delete
  using (es_admin());

-- 6. Políticas de firmas: se captura antes de marcar Entregado; después solo admin
drop policy if exists "Firmas: via proyecto" on firmas;
drop policy if exists "Firmas: ver" on firmas;
drop policy if exists "Firmas: capturar" on firmas;
drop policy if exists "Firmas: reemplazar" on firmas;
drop policy if exists "Firmas: borrar admin" on firmas;

create policy "Firmas: ver" on firmas for select
  using (es_admin() or exists (select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid()));

create policy "Firmas: capturar" on firmas for insert
  with check (es_admin() or exists (select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid() and estatus <> 'Entregado'));

create policy "Firmas: reemplazar" on firmas for update
  using (es_admin() or exists (select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid() and estatus <> 'Entregado'));

create policy "Firmas: borrar admin" on firmas for delete
  using (es_admin());

-- 7. Storage: buckets privados y permisos (subir y ver; borrar solo desde el panel)
insert into storage.buckets (id, name, public) values
  ('fotos', 'fotos', false),
  ('firmas', 'firmas', false)
on conflict (id) do nothing;

drop policy if exists "Fotos: subir autenticado" on storage.objects;
drop policy if exists "Fotos: ver autenticado" on storage.objects;
drop policy if exists "Firmas: subir autenticado" on storage.objects;
drop policy if exists "Firmas: ver autenticado" on storage.objects;
drop policy if exists "Firmas: reemplazar autenticado" on storage.objects;

create policy "Fotos: subir autenticado" on storage.objects for insert
  to authenticated with check (bucket_id = 'fotos');
create policy "Fotos: ver autenticado" on storage.objects for select
  to authenticated using (bucket_id = 'fotos');
create policy "Firmas: subir autenticado" on storage.objects for insert
  to authenticated with check (bucket_id = 'firmas');
create policy "Firmas: ver autenticado" on storage.objects for select
  to authenticated using (bucket_id = 'firmas');

-- 8. Refrescar caché de la API
notify pgrst, 'reload schema';
