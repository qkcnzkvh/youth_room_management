-- ⚠ 임시(개발용): 로그인이 없는 8단계에서만 쓴다. 누구나(anon) 읽고 쓸 수 있다.
-- 9~10단계에서 로그인과 정식 RLS(rls.sql)를 만들 때 이 정책들을 삭제한다.
alter table public.spaces enable row level security;
alter table public.items  enable row level security;

drop policy if exists dev_spaces_read   on public.spaces;
drop policy if exists dev_items_all     on public.items;
drop policy if exists dev_photos_insert on storage.objects;
drop policy if exists dev_photos_delete on storage.objects;

create policy dev_spaces_read on public.spaces for select to anon using (true);
create policy dev_items_all   on public.items  for all    to anon using (true) with check (true);
create policy dev_photos_insert on storage.objects for insert to anon with check (bucket_id = 'item-photos');
create policy dev_photos_delete on storage.objects for delete to anon using (bucket_id = 'item-photos');

-- 표 접근 권한(GRANT). 최근 Supabase는 새 표에 anon 권한을 자동으로 주지 않는다.
grant usage on schema public to anon;
grant select on public.spaces to anon;
grant select, insert, update, delete on public.items to anon;
grant usage, select on all sequences in schema public to anon;
grant execute on function public.adjust_stock(bigint, int), public.set_stock(bigint, int) to anon;
