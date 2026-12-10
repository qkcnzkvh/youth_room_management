-- 메모에 적혀 있던 팀(○○팀)·'약품'·'쉐키나'를 태그로 옮기고, 칸 이름(예: '관리1')이 메모에 남아 있으면 빼고, '수량 원본: 4권' 같은 메모는 단위('권')만 남긴다.
-- tags.sql 을 먼저 실행한 뒤 실행한다. 여러 번 실행해도 안전하다(옮길 것이 없으면 건드리지 않는다).
do $$
declare
  r record; part text; teams text[]; extra text[]; keep text[]; unit text;
begin
  for r in select id, note, tags, slot from public.items where note ~ '(팀|수량 원본|약품|쉐키나)|^[^ ]+ · ' loop
    teams := '{}'; extra := '{}'; keep := '{}';
    foreach part in array string_to_array(r.note, ' · ') loop
      part := btrim(part);
      if part ~ '^[가-힣A-Za-z0-9]+팀$' then
        teams := teams || part;
      elsif part in ('약품', '쉐키나') then
        extra := extra || part;
      elsif part like '수량 원본:%' then
        unit := btrim(regexp_replace(regexp_replace(substr(part, char_length('수량 원본:') + 1), '[0-9]+', '', 'g'), '이상', '', 'g'));
        if unit <> '' then keep := keep || unit; end if;
      elsif part = split_part(r.slot, ' ', 1) then
        null; -- 칸 이름은 이미 '칸' 항목에 있으므로 메모에서 뺀다
      elsif part <> '' then
        keep := keep || part;
      end if;
    end loop;
    update public.items
       set tags = array(select t from unnest(teams || extra || r.tags) with ordinality u(t, n) group by t order by min(n)),
           note = array_to_string(keep, ' · ')
     where id = r.id;
  end loop;
end $$;
