-- 정식 권한(RLS). rls_dev_temp.sql 의 임시 권한을 모두 걷어내고 승인된 사용자만 접근하게 한다.
-- 실행 전에 schema.sql(profiles 포함)을 먼저 실행해야 한다. 여러 번 실행해도 안전하다.

-- 0) 임시 개발용 정책·권한 제거
drop policy if exists dev_spaces_read   on public.spaces;
drop policy if exists dev_items_all     on public.items;
drop policy if exists dev_photos_insert on storage.objects;
drop policy if exists dev_photos_delete on storage.objects;
revoke all on public.spaces, public.items from anon;
revoke execute on function public.adjust_stock(bigint, int), public.set_stock(bigint, int) from anon;
revoke usage, select on all sequences in schema public from anon;

-- 1) 판별 함수 (RLS 안에서 profiles를 읽을 때 재귀되지 않도록 security definer)
create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved')
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved' and role = 'admin')
$$;
revoke execute on function public.is_approved(), public.is_admin() from public, anon;
grant  execute on function public.is_approved(), public.is_admin() to authenticated;

-- 2) 표 권한: 로그인한 사용자(authenticated)에게만, 필요한 만큼만
alter table public.profiles enable row level security;
alter table public.spaces   enable row level security;
alter table public.items    enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (role, status) on public.profiles to authenticated;

revoke all on public.spaces from authenticated;
grant select on public.spaces to authenticated;
grant update (name) on public.spaces to authenticated;

revoke all on public.items from authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.adjust_stock(bigint, int), public.set_stock(bigint, int) to authenticated;

-- 3) 정책
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists spaces_select on public.spaces;
drop policy if exists spaces_admin_update on public.spaces;
create policy spaces_select on public.spaces for select to authenticated using (public.is_approved());
create policy spaces_admin_update on public.spaces for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists items_approved_all on public.items;
create policy items_approved_all on public.items for all to authenticated
  using (public.is_approved()) with check (public.is_approved());

drop policy if exists photos_insert on storage.objects;
drop policy if exists photos_delete on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'item-photos' and public.is_approved());
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'item-photos' and public.is_approved());
