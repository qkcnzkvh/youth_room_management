-- 8단계: 공간과 비품 테이블. Supabase SQL 편집기에서 실행한다. (profiles는 9단계에서 추가)

create table if not exists public.spaces (
  id         bigint generated always as identity primary key,
  slug       text   not null unique,
  name       text   not null check (length(trim(name)) > 0),
  sort_order int    not null default 0
);

create table if not exists public.items (
  id         bigint generated always as identity primary key,
  space_id   bigint not null references public.spaces(id) on delete cascade,
  name       text   not null check (length(trim(name)) > 0),
  quantity   int    not null default 0 check (quantity >= 0),
  photo_path text,
  note       text   not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_space_id_idx on public.items(space_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists items_touch_updated_at on public.items;
create trigger items_touch_updated_at before update on public.items
  for each row execute function public.touch_updated_at();

-- 사진 저장소(공개 읽기). 업로드 권한은 rls 파일에서 정한다.
insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', true)
on conflict (id) do nothing;

-- ============================================================
-- 9단계: 사용자 프로필 (로그인은 이름+비밀번호 4자리, 승인은 관리자가 한다)
-- ============================================================
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  role       text not null default 'user'    check (role in ('user', 'admin')),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  created_at timestamptz not null default now()
);

-- 가입하면 자동으로 profile을 만든다. role/status는 항상 기본값(user/pending)이며
-- 가입 시 클라이언트가 보낸 값으로는 절대 정해지지 않는다(이름만 사용).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), '이름없음'), 20));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
