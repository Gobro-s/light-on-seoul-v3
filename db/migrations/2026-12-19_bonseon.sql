-- 본선 시연 화면(서울시·운영사·시민·상인·작가)이 쓰는 칸과 표. 이미 돌고 있는 DB에 한 번 실행한다.
-- 실행 순서: 이 파일 → db/bonseon.sql(값). 같은 내용이 db/schema.sql 끝에도 있다.
-- code가 찬 줄이 본선 데이터다. reset_demo는 이 줄을 지우지 않는다. 기존 줄은 건드리지 않는다.

alter table alleys add column code text unique, add column dong text, add column zones jsonb,
  add column route text, add column length_m real, add column theme text;
alter table surfaces add column code text unique, add column position_m real;

create table artists (                           -- 본선 작가. 계정과 따로 둔다(시연 작가는 계정이 없다)
  code      text primary key,
  name      text not null,
  kind      text not null check (kind in ('전시', '굿즈')),
  track     text check (track in ('예비', '청년')),   -- 전시 작가만
  alley     text references alleys,
  age       int,
  quarters  int  not null default 1,           -- 참여 분기 수
  field     text,
  school    text,
  fee       int  not null default 0             -- 이번 분기 참가비. 예비작가 첫 분기는 0
);
alter table artworks add column code text unique, add column artist_code text references artists,
  add column technique text, add column price int not null default 0 check (price >= 0),
  add column edition text, add column scans int not null default 0;
alter table goods add column code text unique, add column artist_code text references artists,
  add column type text, add column price int check (price >= 0), add column city_bought int not null default 0,
  add column online_stock int not null default 0, add column online_sold int not null default 0, add column description text;
alter table shops add column code text unique, add column category text, add column image_url text,
  add column gacha_threshold int check (gacha_threshold >= 1000),
  add column gacha_stock int not null default 0 check (gacha_stock >= 0),
  add column gacha_given int not null default 0 check (gacha_given >= 0),
  add column near_surface_id int references surfaces;

create table surface_slots (                     -- 장비 하나에 고보판 4칸. 칸마다 작품이 돈다
  surface_id  int not null references surfaces on delete cascade,
  slot        int not null check (slot between 1 and 4),
  artwork_id  int not null references artworks on delete cascade,
  primary key (surface_id, slot)
);
create table orders (                            -- 작품·굿즈 주문. 시연 결제라 카드 정보는 없다
  code        text primary key,                  -- 예: LOS-1201
  at          timestamptz not null,
  buyer_mode  text not null check (buyer_mode in ('회원', '비회원')),
  buyer_name  text not null,                     -- 가린 이름. 예: 김*나
  total       int  not null check (total >= 0),
  commission  int  generated always as (round(total * 0.1)::int) stored   -- 운영사 수수료 10%, 나머지가 작가 몫
);
create table order_items (
  order_code  text not null references orders on delete cascade,
  item_code   text not null,                     -- 작품 code 또는 굿즈 code
  qty         int  not null check (qty > 0),
  price       int  not null check (price >= 0),
  primary key (order_code, item_code)
);
create table artist_applications (               -- 다음 분기 공모 접수(계정 없이도 낸다)
  code           text primary key,
  quarter        text not null,                  -- 예: 2027-1
  name           text not null,
  kind           text not null check (kind in ('전시', '굿즈')),
  alley          text references alleys,
  claimed_track  text check (claimed_track in ('예비', '청년')),
  age            int,
  first_show     text,
  solo_shows     int  not null default 0,
  proof          text,
  note           text,
  status         text not null default '접수' check (status in ('접수', '통과', '보완', '탈락'))
);

alter table artists enable row level security;
alter table surface_slots enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table artist_applications enable row level security;
revoke all on artists, surface_slots, orders, order_items, artist_applications from anon, authenticated;
grant select on surface_slots to anon, authenticated;
create policy read_all on surface_slots for select using (true);
grant all on artists, surface_slots, orders, order_items, artist_applications to service_role;

-- 시연 초기화가 본선 줄(code가 찬 줄)은 지우지 않게 한다.
create or replace function reset_demo() returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth_role() is distinct from 'admin' then raise exception '관리자만 초기화할 수 있습니다'; end if;
  delete from visits where true;
  delete from coupons where true;
  delete from applications where true;
  delete from shop_applications where true;
  delete from light_routes where true;
  delete from goods where id > 100 and code is null;
  update goods set status = '선정', shop_id = 3, stock = 20 where id = 1;
  update surfaces set stopped = false where true;
  update surfaces set artwork_id = null, apl = 0 where code is null;
  delete from artworks where id > 100 and code is null;
  update surfaces set artwork_id = 1, apl = 0.2713 where id = 1;
  update surfaces set artwork_id = 2, apl = 0.4867 where id = 4;
  update surfaces set artwork_id = 3, apl = 0.2157 where id = 7;
  delete from calls where id > 100;
  update calls set status = '모집' where true;
  update shops set open = true where true;
  update control set demo_time = '20:59', started_at = now(), crowd = 0 where true;
end $$;

-- QR 화면 할인권은 "n% 할인"으로 보인다. 팀 시연 가게 중 금액 할인 3곳을 비율로 바꾼다(seed.sql과 같은 값).
update shops set discount = '칼국수 10% 할인' where id = 1 and discount = '칼국수 1,000원 할인';
update shops set discount = '떡볶이 15% 할인' where id = 3 and discount = '떡볶이 1,000원 할인';
update shops set discount = '만두 20% 할인'   where id = 5 and discount = '만두 1판 500원 할인';
