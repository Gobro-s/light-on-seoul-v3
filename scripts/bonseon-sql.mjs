// entities/bonseon/data.ts(본선 시연 데이터)를 DB에 넣는 SQL로 바꿔 db/bonseon.sql에 쓴다.
// 실행: npm run db:bonseon  (data.ts를 고치면 다시 돌린다)
import { writeFileSync } from "node:fs";

const d = await import("../entities/bonseon/data.ts");
const { pointAlong } = await import("../features/city-common/geo.ts");

const q = (v) => (v === undefined || v === null ? "null" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);
const j = (v) => `${q(JSON.stringify(v))}::jsonb`;
const rows = (head, list) => (list.length ? `insert into ${head} values\n  ${list.map((r) => `(${r.join(", ")})`).join(",\n  ")};\n` : "");
const num = (code) => Number(code.replace(/\D/g, ""));
const alleyName = (id) => id && d.alleyById(id).name;

// 번호: 팀 시연 줄(1~9, 1~6)과 겹치지 않게 장비 101~, 가게 101~, 작품·굿즈 1001~.
// ponytail: 작품·굿즈 번호는 identity(101부터)가 900번 넘게 새로 만들면 겹친다. 그만큼 쌓이면 범위를 옮긴다.
const surfaceId = new Map(d.devices.map((dv, i) => [dv.id, 101 + i]));
const workId = (code) => 1000 + num(code);
const POINTS = [{ x: 150, y: 90 }, { x: 645, y: 120 }, { x: 650, y: 415 }, { x: 145, y: 440 }];
const at = (dv) => pointAlong(d.alleyById(dv.alleyId).path, dv.positionM / d.alleyById(dv.alleyId).lengthM);
const slot1 = new Map(d.works.filter((w) => w.slot === 1).map((w) => [w.deviceId, w]));

const out = [
  "-- 본선 시연 데이터. scripts/bonseon-sql.mjs가 entities/bonseon/data.ts에서 만든다(손으로 고치지 않는다).",
  "-- db/migrations/2026-12-19_bonseon.sql 다음에 실행한다.",
  rows("alleys (name, district, path, source, code, dong, zones, route, length_m, theme)", d.alleys.map((a) => [
    q(a.name), q("도봉구"), j(a.path.map(([lat, lng]) => [lng, lat])), q(d.alleySource), q(a.id), q(a.dong), j(a.zones), q(a.route), a.lengthM, q(a.theme),
  ])),
  rows("artists (code, name, kind, track, alley, age, quarters, field, school, fee)", d.artists.map((a) => [
    q(a.id), q(a.name), q(a.kind === "exhibit" ? "전시" : "굿즈"), q(a.track && (a.track === "prep" ? "예비" : "청년")),
    q(alleyName(a.alleyId)), a.age, a.quarters, q(a.field), q(a.school), d.feeDue(a),
  ])),
  rows("artworks (id, title, artist_name, medium, image_url, description, verdict, code, artist_code, technique, price, edition, scans)", d.works.map((w) => [
    workId(w.id), q(w.title), q(d.artistById(w.artistId).name), q("이미지"), q(w.image), j({ ko: w.description }), q("pass"),
    q(w.id), q(w.artistId), q(w.medium), w.price, q(w.edition), w.scans,
  ])),
  rows("surfaces (id, alley, seq, lat, lng, artwork_id, points, reflectance, limit_cd, code, position_m)", d.devices.map((dv) => {
    const [lat, lng] = at(dv), w = slot1.get(dv.id);
    return [surfaceId.get(dv.id), q(alleyName(dv.alleyId)), dv.no, lat, lng, w ? workId(w.id) : "null", j(POINTS), 0.45, 25, q(dv.id), dv.positionM];
  })),
  rows("surface_slots (surface_id, slot, artwork_id)", d.works.map((w) => [surfaceId.get(w.deviceId), w.slot, workId(w.id)])),
  rows("goods (id, maker_name, title, image_url, status, code, artist_code, type, price, city_bought, online_stock, online_sold, description)", d.goods.map((g) => [
    1000 + num(g.id), q(d.artistById(g.artistId).name), q(g.name), q(g.image), q("선정"),
    q(g.id), q(g.artistId), q(g.type), g.price, g.cityBought, g.onlineStock, g.onlineSold, q(g.description),
  ])),
  // QR 화면 할인권: 가게마다 전 메뉴 10·15·20% 할인, 장비에서 걸어서 2~4분(시연 값)
  rows("shops (id, name, alley, lat, lng, open, code, category, image_url, gacha_threshold, gacha_stock, gacha_given, near_surface_id, discount, minutes)", d.shops.map((s, i) => {
    const [lat, lng] = at(d.devices.find((dv) => dv.id === s.nearDeviceId));
    return [100 + num(s.id), q(s.name), q(alleyName(s.alleyId)), lat, lng, "true", q(s.id), q(s.category), q(s.image), s.gachaThreshold, s.gachaStock, s.givenThisQuarter, surfaceId.get(s.nearDeviceId), q(`전 메뉴 ${[10, 15, 20][i % 3]}% 할인`), 2 + (i % 3)];
  })),
  // 다음 분기 공모: 골목마다 전시 하나(번호 11~15), 굿즈 하나(16). 팀 시연 공모(1·2)와 겹치지 않는 1~100 안 번호라 초기화에도 남는다.
  rows("calls (id, kind, title, theme, alley, starts_on, ends_on, deadline, slots)", [
    ...d.alleys.map((a, i) => [11 + i, q("전시"), q(`${d.nextQuarter.label} ${a.name} 전시`), q(a.theme), q(a.name), q("2027-01-01"), q("2027-03-31"), q("2026-12-10"), d.worksPerAlley(a.id)]),
    [16, q("굿즈"), q(`${d.nextQuarter.label} 굿즈`), q("다섯 골목 테마"), q(d.alleys[0].name), q("2027-01-01"), q("2027-03-31"), q("2026-12-10"), d.goods.length],
  ]),
  rows("orders (code, at, buyer_mode, buyer_name, total)", d.seedOrders.map((o) => [
    q(o.id), q(`${o.at}+09`), q(o.buyer.mode === "member" ? "회원" : "비회원"), q(o.buyer.name), o.total,
  ])),
  rows("order_items (order_code, item_code, qty, price)", d.seedOrders.flatMap((o) => o.items.map((it) => [q(o.id), q(it.id), it.qty, it.price]))),
  rows("artist_applications (code, quarter, name, kind, alley, claimed_track, age, first_show, solo_shows, proof, note)", d.applications.map((a) => [
    q(a.id), q(d.nextQuarter.id), q(a.name), q(a.kind === "exhibit" ? "전시" : "굿즈"), q(alleyName(a.alleyId)),
    q(a.claimedTrack && (a.claimedTrack === "prep" ? "예비" : "청년")), a.age, q(a.firstShow), a.soloShows, q(a.proof), q(a.note),
  ])),
];
writeFileSync(new URL("../db/bonseon.sql", import.meta.url), out.join("\n"));
console.log("db/bonseon.sql", d.alleys.length, "골목", d.devices.length, "장비", d.works.length, "작품", d.goods.length, "굿즈", d.shops.length, "가게");
