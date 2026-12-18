-- 시연용 값. 실제 가게, 작가, 작품이 아니다.
-- shortcut: 골목 점수 재료(crowd, quiet, dark)는 진단 지도 담당이 실제 자료로 채울 때까지 임시값.
insert into alleys (name, district, crowd, quiet, dark, source) values
  ('창동 골목 1', '도봉구', 0.8, 0.6, 0.7, '시연용 임시값'),
  ('창동 골목 2', '도봉구', 0.6, 0.7, 0.8, '시연용 임시값'),
  ('창동 골목 3', '도봉구', 0.4, 0.8, 0.9, '시연용 임시값');

-- 골목마다 가게 2곳. 모두 문을 연 상태로 시작한다.
insert into shops (id, name, alley, discount, minutes, stay, voucher, open) values
  (1, '국숫집 가', '창동 골목 1', '칼국수 10% 할인',    2, 20, true,  true),
  (2, '카페 나',   '창동 골목 1', '음료 10% 할인',       3, 30, false, true),
  (3, '분식집 다', '창동 골목 2', '떡볶이 15% 할인',    2, 15, true,  true),
  (4, '호프 라',   '창동 골목 2', '안주 10% 할인',       4, 40, false, true),
  (5, '만둣집 마', '창동 골목 3', '만두 20% 할인',      1, 15, true,  true),
  (6, '꽃집 바',   '창동 골목 3', '꽃 한 송이 10% 할인', 3, 10, false, true);

-- 시연 작품 3점: 그림 2점, 영상 1점.
-- 작품 1은 포트폴리오 주소가 있고(시연용 쪽), 2·3은 아직 없다.
insert into artworks (id, title, artist_name, medium, image_url, video_url, portfolio_url, verdict, description) values
  (1, '작품 1', '작가 1', '이미지', '/art/art1.svg', null, '/demo/portfolio-1.html', 'pass', '{"ko":"어두운 언덕 위로 분홍 달이 뜨고 초록 물결이 골목으로 흘러옵니다.","en":"A pink moon rises over dark hills as a green wave flows toward the alley.","ja":"暗い丘に桃色の月が昇り、緑の波が路地へ流れてきます。","zh":"粉色的月亮在暗色山丘上升起，绿色的波浪流向小巷。"}'),
  (2, '작품 2', '작가 2', '영상', '/art/art2.svg', '/art/art2.mp4', null, 'pass', '{"ko":"보랏빛 밤에 민트와 분홍 지붕 두 채가 나란히 서 있습니다.","en":"Two roofs, mint and pink, stand side by side in a violet night.","ja":"紫の夜に、ミントと桃色の屋根が二つ並んでいます。","zh":"紫色的夜里，薄荷色和粉色的两座屋顶并排而立。"}'),
  (3, '작품 3', '작가 3', '이미지', '/art/art3.svg', null, null, 'pass', '{"ko":"붉은 벽 한가운데 하늘빛 둥근 창이 열려 있습니다.","en":"A sky-blue round window opens in the middle of a red wall.","ja":"赤い壁の真ん中に、空色の丸い窓が開いています。","zh":"红墙中央开着一扇天蓝色的圆窗。"}');

-- 작품 자리 9개: 골목마다 3개가 빛의 길로 줄지어 선다(seq 1~3). 3번째 자리(3, 6, 9번)는 주거지 옆이라 상한이 15 cd/㎡.
-- 골목마다 첫 자리(1, 4, 7번)에 작품이 서 있다.
insert into surfaces (id, alley, seq, residential, artwork_id, apl, reflectance, limit_cd, points)
select i, '창동 골목 ' || ((i - 1) / 3 + 1), (i - 1) % 3 + 1, i % 3 = 0,
  case i when 1 then 1 when 4 then 2 when 7 then 3 end, case i when 1 then 0.2713 when 4 then 0.4867 when 7 then 0.2157 else 0 end,
  case when i % 3 = 0 then 0.2 else 0.45 end, case when i % 3 = 0 then 15 else 25 end,
  case when i % 3 = 0 then '[{"x":300,"y":254},{"x":527,"y":254},{"x":713,"y":464},{"x":105,"y":464}]'::jsonb
       else '[{"x":150,"y":90},{"x":645,"y":120},{"x":650,"y":415},{"x":145,"y":440}]'::jsonb end
from generate_series(1, 9) i;

-- 모집 중인 공모 둘: 골목 2의 전시 공모와 같은 테마의 굿즈 공모.
insert into calls (id, kind, title, theme, alley, starts_on, ends_on, deadline, slots) values
  (1, '전시', '창동 골목 2 겨울 전시', '밤의 동물들', '창동 골목 2', '2027-01-01', '2027-01-14', '2026-12-31', 2),
  (2, '굿즈', '밤의 동물들 굿즈',      '밤의 동물들', '창동 골목 2', '2027-01-01', '2027-01-14', '2026-12-31', 3);

-- 이미 선정되어 분식집 다(골목 2)의 뽑기 기계에 놓인 굿즈 하나.
insert into goods (id, maker_id, maker_name, title, image_url, status, shop_id, stock) values
  (1, null, '작가 4', '달토끼 키링', '/art/art1.svg', '선정', 3, 20);

insert into control default values;

-- 계정과 가게 잇기. 대시보드에서 계정을 먼저 만든 뒤 실행한다. 계정이 없으면 아무 일도 하지 않는다.
-- admin@, shop1@~shop6@, maker…@, 그 밖은 작가.
update auth.users set raw_app_meta_data = raw_app_meta_data || jsonb_build_object('role',
  case when email like 'admin%' then 'admin' when email like 'shop%' then 'shop'
       when email like 'maker%' then 'maker' else 'artist' end)
  where email like '%@lightonseoul.test';
update shops set owner_id = (select id from auth.users where email = 'shop' || shops.id || '@lightonseoul.test') where true;
