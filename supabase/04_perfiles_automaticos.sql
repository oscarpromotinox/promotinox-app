-- ============================================================
-- 04 — Perfil automático al dar de alta un usuario + usuarios Mexicali/SLRC
-- Se puede correr más de una vez.
-- ============================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, nombre, role)
  values (new.id, new.email, split_part(new.email, '@', 1), 'vendedor')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

insert into profiles (id, email, nombre, role)
select id, email, split_part(email, '@', 1), 'vendedor'
from auth.users
where id not in (select id from profiles);

update profiles set sucursal = 'Mexicali', nombre = 'Francisco Casillas' where email = 'francisco.casillas@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Sergio Villanueva'  where email = 'sergio.villanueva@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'David Morales'      where email = 'david.morales@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Oscar Benítez'      where email = 'oscardaniel@promotinox.com.mx';
update profiles set sucursal = 'Mexicali', nombre = 'Roberto Romero'     where email = 'roberto.romero@promotinox.com.mx';
update profiles set sucursal = 'SLRC',     nombre = 'Florencio Aguilar'  where email = 'faguilar@promotinox.com.mx';

select u.email, p.nombre, p.role, p.sucursal
from auth.users u left join profiles p on p.id = u.id
order by p.sucursal nulls first, u.email;
