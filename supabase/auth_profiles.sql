-- profiles 표와 가입 트리거만 따로 실행하는 파일 (schema.sql 아래쪽 9단계 부분과 같은 내용)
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
