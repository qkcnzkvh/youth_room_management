-- 관리자가 DB를 직접 호출해도 자기 자신의 role/status는 바꾸지 못하게 한다.
-- (화면에서는 이미 막혀 있지만, 마지막 관리자가 실수로 자기 권한을 잃는 일을 DB에서도 막는다.)
-- SQL 편집기(auth.uid()가 비어 있음)에서 실행하는 make_admin.sql 등은 영향받지 않는다.
-- 여러 번 실행해도 안전하다.

create or replace function public.guard_profile_self_change() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null
     and old.id = auth.uid()
     and (new.role is distinct from old.role or new.status is distinct from old.status) then
    raise exception '자기 자신의 등급과 승인 상태는 바꿀 수 없어요.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard_self on public.profiles;
create trigger profiles_guard_self before update on public.profiles
  for each row execute function public.guard_profile_self_change();
