-- ============================================================
-- 03 — Sucursales, encuesta de satisfacción y entrega en un solo paso
-- Correr DESPUÉS de crear los usuarios de Mexicali y SLRC en Authentication.
-- Se puede correr más de una vez.
-- ============================================================

-- 1. Sucursal en perfiles y proyectos
alter table profiles add column if not exists sucursal text
  check (sucursal in ('Tijuana', 'Mexicali', 'SLRC'));
alter table proyectos add column if not exists sucursal text
  check (sucursal in ('Tijuana', 'Mexicali', 'SLRC'));

-- 2. Nombres y sucursal de cada usuario
update profiles set sucursal = 'Tijuana' where email in (
  'oscar@promotinox.com.mx',
  'alejandrogonzalez@promotinox.com.mx',
  'rauljuarez@promotinox.com.mx',
  'sergiogonzalez@promotinox.com.mx',
  'santiagogonzalez@promotinox.com.mx',
  'ezequielflores@promotinox.com.mx',
  'patriciabastida@promotinox.com.mx',
  'armandomunguia@promotinox.com.mx'
);

update profiles set sucursal = 'Mexicali', nombre = 'Francisco Casillas' where email = 'francisco.casillas@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Sergio Villanueva'  where email = 'sergio.villanueva@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'David Morales'      where email = 'david.morales@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Oscar Benítez'      where email = 'oscardaniel@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Roberto Romero'     where email = 'roberto.romero@promotinox.com.mx';
update profiles set sucursal = 'SLRC',     nombre = 'Florencio Aguilar'  where email = 'faguilar@promotinox.com.mx';

-- 3. Cada proyecto toma la sucursal de su vendedor
update proyectos p set sucursal = pr.sucursal
from profiles pr
where pr.id = p.vendedor_id and p.sucursal is null;

create or replace function asignar_sucursal()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sucursal is null then
    select sucursal into new.sucursal from profiles where id = new.vendedor_id;
  end if;
  return new;
end;
$$;

drop trigger if exists proyectos_sucursal on proyectos;
create trigger proyectos_sucursal
  before insert on proyectos
  for each row execute procedure asignar_sucursal();

-- 4. Encuesta de satisfacción
create table if not exists encuestas (
  id uuid default gen_random_uuid() primary key,
  proyecto_id uuid not null unique references proyectos(id) on delete cascade,
  calidad_producto text not null,
  coincide_cotizado text not null,
  entrega_a_tiempo text not null,
  calidad_instalacion text not null,
  atencion_instaladores text not null,
  limpieza_area text not null,
  atencion_vendedor text not null,
  claridad_info text not null,
  recomendacion int not null check (recomendacion between 0 and 10),
  comentarios text,
  inicio timestamptz,
  created_at timestamptz default now()
);

alter table encuestas enable row level security;

-- El vendedor solo puede crearla (al entregar). Nunca verla ni editarla.
drop policy if exists "Encuestas: ver admin" on encuestas;
drop policy if exists "Encuestas: crear" on encuestas;
drop policy if exists "Encuestas: editar admin" on encuestas;
drop policy if exists "Encuestas: borrar admin" on encuestas;

create policy "Encuestas: ver admin" on encuestas for select
  using (es_admin());
create policy "Encuestas: crear" on encuestas for insert
  with check (es_admin() or exists (
    select 1 from proyectos where id = proyecto_id and vendedor_id = auth.uid() and estatus <> 'Entregado'));
create policy "Encuestas: editar admin" on encuestas for update
  using (es_admin());
create policy "Encuestas: borrar admin" on encuestas for delete
  using (es_admin());

-- 5. Reglas al entregar: ahora también exige encuesta
create or replace function validar_proyecto()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  hoy date := (now() at time zone 'America/Tijuana')::date;
  pasa_a_entregado boolean := new.estatus = 'Entregado'
    and (tg_op = 'INSERT' or old.estatus is distinct from 'Entregado');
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
  if pasa_a_entregado then
    if new.autorizo_entrega is null or new.email_cliente is null or new.fecha_entrega is null then
      raise exception 'Faltan datos de entrega';
    end if;
    if not exists (select 1 from firmas where proyecto_id = new.id) then
      raise exception 'Falta la firma del cliente';
    end if;
    if not exists (select 1 from encuestas where proyecto_id = new.id) then
      raise exception 'Falta la encuesta del cliente';
    end if;
  end if;
  return new;
end;
$$;

-- 6. Entrega en una sola operación: firma + encuesta + estatus.
--    Si algo falla, no se guarda nada (no quedan entregas a medias).
create or replace function entregar_proyecto(
  p_proyecto_id uuid,
  p_firmante text,
  p_email text,
  p_fecha date,
  p_firma_path text,
  p_encuesta jsonb
) returns void language plpgsql set search_path = public as $$
begin
  if exists (select 1 from firmas where proyecto_id = p_proyecto_id) then
    update firmas set storage_path = p_firma_path, firmante = p_firmante, created_at = now()
    where proyecto_id = p_proyecto_id;
  else
    insert into firmas (proyecto_id, storage_path, firmante)
    values (p_proyecto_id, p_firma_path, p_firmante);
  end if;

  if es_admin() and exists (select 1 from encuestas where proyecto_id = p_proyecto_id) then
    delete from encuestas where proyecto_id = p_proyecto_id;
  end if;

  insert into encuestas (
    proyecto_id, calidad_producto, coincide_cotizado, entrega_a_tiempo, calidad_instalacion,
    atencion_instaladores, limpieza_area, atencion_vendedor, claridad_info,
    recomendacion, comentarios, inicio
  ) values (
    p_proyecto_id,
    p_encuesta->>'calidad_producto',
    p_encuesta->>'coincide_cotizado',
    p_encuesta->>'entrega_a_tiempo',
    p_encuesta->>'calidad_instalacion',
    p_encuesta->>'atencion_instaladores',
    p_encuesta->>'limpieza_area',
    p_encuesta->>'atencion_vendedor',
    p_encuesta->>'claridad_info',
    (p_encuesta->>'recomendacion')::int,
    nullif(trim(p_encuesta->>'comentarios'), ''),
    (p_encuesta->>'inicio')::timestamptz
  );

  update proyectos set
    estatus = 'Entregado',
    autorizo_entrega = p_firmante,
    email_cliente = lower(trim(p_email)),
    fecha_entrega = p_fecha
  where id = p_proyecto_id;

  if not found then
    raise exception 'No tienes permiso para entregar este proyecto';
  end if;
end;
$$;

grant execute on function entregar_proyecto(uuid, text, text, date, text, jsonb) to authenticated;

-- 7. Revisión: todos los usuarios con su sucursal
notify pgrst, 'reload schema';
select email, nombre, role, sucursal from profiles order by sucursal, nombre;
