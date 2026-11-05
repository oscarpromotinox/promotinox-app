-- ============================================================
-- 06 — El administrador puede ver el perfil (nombre) de todos los vendedores
-- Se puede correr más de una vez.
-- ============================================================

drop policy if exists "Perfiles: admin ve todos" on profiles;
create policy "Perfiles: admin ve todos" on profiles for select
  using (es_admin());
