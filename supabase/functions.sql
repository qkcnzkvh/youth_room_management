-- 재고는 DB에서 quantity = quantity + delta 로 처리해 동시 수정에도 안전하게 한다.
-- security invoker(기본값)이므로 호출자의 RLS 권한이 그대로 적용된다.

create or replace function public.adjust_stock(p_item_id bigint, p_delta int)
returns int
language plpgsql
as $$
declare
  new_qty int;
begin
  update public.items
     set quantity = quantity + p_delta
   where id = p_item_id
     and quantity + p_delta >= 0
  returning quantity into new_qty;

  if not found then
    if exists (select 1 from public.items where id = p_item_id) then
      raise exception '수량은 0 미만이 될 수 없어요.' using errcode = 'P0001';
    end if;
    raise exception '비품을 찾을 수 없어요.' using errcode = 'P0002';
  end if;
  return new_qty;
end $$;

create or replace function public.set_stock(p_item_id bigint, p_value int)
returns int
language plpgsql
as $$
declare
  new_qty int;
begin
  if p_value is null or p_value < 0 then
    raise exception '수량은 0 이상이어야 해요.' using errcode = 'P0001';
  end if;
  update public.items set quantity = p_value where id = p_item_id returning quantity into new_qty;
  if not found then
    raise exception '비품을 찾을 수 없어요.' using errcode = 'P0002';
  end if;
  return new_qty;
end $$;
