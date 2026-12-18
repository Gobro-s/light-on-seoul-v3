-- 2026-12-18c 다음에 실행한다. 송출(작품을 장비에 거는 것)은 관리자만 한다. 작가는 직접 걸지 못한다.
create or replace function confirm_fit(p_surface int, p_artwork int, p_points jsonb, p_apl real) returns surfaces
  language plpgsql security definer set search_path = public as $$
declare s surfaces;
begin
  if auth_role() is distinct from 'admin' then raise exception '송출은 관리자만 합니다'; end if;
  if exists (select 1 from applications where artwork_id = p_artwork and status not in ('선정', '전시'))
    then raise exception '선정된 작품만 송출합니다'; end if;
  select * into s from surfaces where id = p_surface for update;
  if not found then raise exception '없는 면입니다'; end if;
  if s.artwork_id is not null and s.artwork_id <> p_artwork then raise exception '이미 다른 작품이 걸린 면입니다'; end if;
  update surfaces set artwork_id = null, apl = 0 where artwork_id = p_artwork and id <> p_surface;
  update surfaces set artwork_id = p_artwork, points = p_points, apl = p_apl where id = p_surface returning * into s;
  update applications set status = '전시', surface_id = p_surface where artwork_id = p_artwork;
  return s;
end $$;
