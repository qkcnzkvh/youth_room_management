-- 비품 태그: items 에 tags 열(글자 목록)을 추가한다. 여러 번 실행해도 안전하다.
alter table public.items add column if not exists tags text[] not null default '{}';
