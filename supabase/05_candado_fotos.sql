-- ============================================================
-- 05 — No se puede marcar Entregado sin al menos 1 foto
-- Se puede correr más de una vez.
-- ============================================================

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
    if not exists (select 1 from fotos where proyecto_id = new.id) then
      raise exception 'Sube al menos una foto antes de entregar';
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
