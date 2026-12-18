-- 되돌리기: 2026-12-18 migration 네 개(a~d)를 모두 되돌려 PR #2 이전(main a21f1d4) 구조로 만든다.
-- 코드를 Revert할 때만 SQL Editor에서 실행한다. 작품 종류, 영상 주소, 포트폴리오 주소, 자리 순서 값은 사라진다.

-- d: 송출 권한을 예전처럼(선정·배정받은 작가도 건다)
drop function confirm_fit(int, int, jsonb, real);
create function confirm_fit(p_surface int, p_artwork int, p_points jsonb, p_apl real) returns surfaces
  language plpgsql security definer set search_path = public as $$
declare s surfaces;
begin
  if auth_role() is distinct from 'admin' and not exists (
    select 1 from applications where artwork_id = p_artwork and artist_id = auth.uid()
      and status in ('선정', '전시') and surface_id = p_surface
  ) then raise exception '걸 수 있는 작품이 아닙니다'; end if;
  select * into s from surfaces where id = p_surface for update;
  if not found then raise exception '없는 면입니다'; end if;
  if s.artwork_id is not null and s.artwork_id <> p_artwork then raise exception '이미 다른 작품이 걸린 면입니다'; end if;
  update surfaces set artwork_id = null, apl = 0 where artwork_id = p_artwork and id <> p_surface;
  update surfaces set artwork_id = p_artwork, points = p_points, apl = p_apl where id = p_surface returning * into s;
  update applications set status = '전시', surface_id = p_surface where artwork_id = p_artwork;
  return s;
end $$;
revoke execute on function confirm_fit from public, anon;
grant execute on function confirm_fit to authenticated;

-- c: 포트폴리오 주소
drop policy admin_portfolio on artworks;
revoke update (portfolio_url) on artworks from authenticated;
alter table artworks drop column portfolio_url;

-- a, b: 작품 종류·영상 주소, 자리 순서 → 벽·바닥
alter table artworks drop column video_url, drop column medium;
alter table surfaces add column kind text check (kind in ('벽', '바닥'));
update surfaces set kind = case when seq % 3 = 0 then '바닥' else '벽' end;
alter table surfaces alter column kind set not null;
alter table surfaces drop column seq;
update storage.buckets set file_size_limit = 4194304, allowed_mime_types = array['image/jpeg'] where id = 'artworks';
