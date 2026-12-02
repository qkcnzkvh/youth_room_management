-- 예시 초기 데이터. 실제 공간 목록은 private/seed.sql(비공개)을 쓴다. slug는 hotspots.js의 키와 같아야 한다.
insert into public.spaces (slug, name, sort_order) values
  ('space-a', '공간 A', 1),
  ('space-b', '공간 B', 2),
  ('space-c', '공간 C', 3)
on conflict (slug) do nothing;
