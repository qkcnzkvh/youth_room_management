-- 캐비넷 같은 한 공간 안의 칸(서랍) 구분: items 에 slot 열을 추가한다. 여러 번 실행해도 안전하다.
alter table public.items add column if not exists slot text not null default '';
