-- 캐비넷(칸이 여러 개인 가구)의 칸 목록·배치. 관리자가 앱에서 이름·크기·추가·삭제를 바꿀 수 있다.
-- 실행 순서: schema.sql → rls.sql 이후 SQL Editor에서 한 번 실행.
create table if not exists public.cabinet_cells (
  id          bigint generated always as identity primary key,
  space_id    bigint not null references public.spaces(id) on delete cascade,
  name        text   not null check (char_length(btrim(name)) between 1 and 30),
  description text   not null default '',
  row_idx     int    not null check (row_idx >= 0),
  col_idx     int    not null check (col_idx between 0 and 3),
  row_span    int    not null default 1 check (row_span between 1 and 4),
  col_span    int    not null default 1 check (col_span between 1 and 4),
  unique (space_id, name)
);

alter table public.cabinet_cells enable row level security;
revoke all on public.cabinet_cells from anon;
revoke all on public.cabinet_cells from authenticated;
grant select, insert, update, delete on public.cabinet_cells to authenticated;

drop policy if exists cells_select on public.cabinet_cells;
drop policy if exists cells_admin_insert on public.cabinet_cells;
drop policy if exists cells_admin_update on public.cabinet_cells;
drop policy if exists cells_admin_delete on public.cabinet_cells;
create policy cells_select       on public.cabinet_cells for select to authenticated using (public.is_approved());
create policy cells_admin_insert on public.cabinet_cells for insert to authenticated with check (public.is_admin());
create policy cells_admin_update on public.cabinet_cells for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy cells_admin_delete on public.cabinet_cells for delete to authenticated using (public.is_admin());

-- 칸 이름을 바꾸면 그 칸에 들어 있던 비품의 칸(slot) 글자도 함께 바꾼다. ('관리1 (잡화)' 처럼 뒤에 설명이 붙은 것 포함)
create or replace function public.rename_cabinet_cell(p_id bigint, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_old   text;
  v_space bigint;
  v_name  text := btrim(p_name);
begin
  if not public.is_admin() then
    raise exception '관리자만 바꿀 수 있어요.' using errcode = 'P0001';
  end if;
  if v_name = '' or char_length(v_name) > 30 then
    raise exception '칸 이름은 1~30자로 입력해 주세요.' using errcode = 'P0001';
  end if;
  select name, space_id into v_old, v_space from public.cabinet_cells where id = p_id;
  if not found then
    raise exception '칸을 찾을 수 없어요.' using errcode = 'P0002';
  end if;
  if v_old = v_name then return; end if;
  if exists (select 1 from public.cabinet_cells where space_id = v_space and name = v_name) then
    raise exception '같은 이름의 칸이 이미 있어요.' using errcode = 'P0001';
  end if;
  update public.cabinet_cells set name = v_name where id = p_id;
  update public.items
     set slot = v_name || substr(slot, char_length(v_old) + 1)
   where space_id = v_space
     and (slot = v_old or left(slot, char_length(v_old) + 1) = v_old || ' ');
end $$;
revoke all on function public.rename_cabinet_cell(bigint, text) from public, anon;
grant execute on function public.rename_cabinet_cell(bigint, text) to authenticated;
