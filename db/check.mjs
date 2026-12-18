// 표 구조와 권한 검사. 메모리 안 Postgres(PGlite)에서 돌고 실제 DB에는 닿지 않는다.
// 실행: cd db && npm i --no-save --prefix . @electric-sql/pglite && node check.mjs
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite(), sql = f => readFileSync(new URL(f, import.meta.url), "utf8");
const U = {
  admin: "00000000-0000-0000-0000-00000000000a", shop1: "00000000-0000-0000-0000-000000000001", shop3: "00000000-0000-0000-0000-000000000003",
  artist1: "00000000-0000-0000-0000-0000000000a1", artist2: "00000000-0000-0000-0000-0000000000a2", maker1: "00000000-0000-0000-0000-0000000000b1",
};
const D1 = "11111111-1111-4111-8111-111111111111", D2 = "22222222-2222-4222-8222-222222222222";

// Supabase가 미리 갖춰 주는 것 흉내. 새 표를 anon에 다 열어 주는 기본값도 똑같이 둔다.
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage; create publication supabase_realtime;
  create table auth.users (id uuid primary key, email text, raw_app_meta_data jsonb default '{}');
  create table storage.buckets (id text, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);
for (const [k, id] of Object.entries(U)) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, k + "@lightonseoul.test"]);
await db.exec(sql("schema.sql")); await db.exec(sql("seed.sql"));

// 실제 요청처럼 역할을 바꿔 한 문장을 실행한다.
async function as(who, q, params = []) {
  const role = who === "anon" || who === "service_role" ? who : "authenticated";
  const { rows: [u] } = await db.query("select raw_app_meta_data m from auth.users where id = $1", [U[who] ?? null]);
  return db.transaction(async tx => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [u ? JSON.stringify({ sub: U[who], app_metadata: u.m }) : ""]);
    await tx.exec(`set local role ${role}`);
    const r = await tx.query(q, params);
    return r.rows.length ? r.rows : r.affectedRows ?? 0;
  });
}
const denied = (who, q, p) => assert.rejects(as(who, q, p), /permission denied|row-level security/, `${who}: ${q}`);
const fails = (who, q, msg, p) => assert.rejects(as(who, q, p), new RegExp(msg), `${who}: ${q}`);
let n = 0; const ok = async (name, f) => { await f(); n++; console.log("통과", name); };

await ok("계정 역할이 이메일대로 붙고 가게 주인이 이어진다", async () => {
  const r = await db.query("select email, raw_app_meta_data ->> 'role' r from auth.users order by email");
  assert.deepEqual(Object.fromEntries(r.rows.map(x => [x.email.split("@")[0], x.r])),
    { admin: "admin", artist1: "artist", artist2: "artist", maker1: "maker", shop1: "shop", shop3: "shop" });
  assert.equal((await db.query("select owner_id from shops where id = 3")).rows[0].owner_id, U.shop3);
});
await ok("작품은 그림·영상뿐: 영상은 파일 주소가 있어야 하고, 한 골목에 같은 순서의 자리는 하나다", async () => {
  assert.deepEqual((await as("anon", "select medium from artworks order by id")).map(r => r.medium), ["이미지", "영상", "이미지"]);
  assert.deepEqual((await as("anon", "select seq from surfaces where alley = '창동 골목 2' order by seq")).map(r => r.seq), [1, 2, 3]);
  await assert.rejects(db.query("insert into artworks (title, artist_name, medium, image_url, verdict) values ('a','a','영상','a','pass')"), /check/);
  await assert.rejects(db.query("insert into artworks (title, artist_name, medium, image_url, verdict) values ('a','a','조명','a','pass')"), /check/);
  await assert.rejects(db.query(`insert into surfaces (id, alley, seq, reflectance, limit_cd, points) values (99, '창동 골목 1', 1, 0.4, 25, '[1,2,3,4]')`), /unique|duplicate/);
});
await ok("포트폴리오 주소는 관리자만 넣고, https나 사이트 안 주소만 된다", async () => {
  assert.equal(await as("artist1", "update artworks set portfolio_url = 'https://a.kr' where id = 1"), 0);
  assert.equal(await as("admin", "update artworks set portfolio_url = 'https://a.kr' where id = 2"), 1);
  await denied("admin", "update artworks set title = 'x' where id = 2");
  await assert.rejects(db.query("update artworks set portfolio_url = 'javascript:alert(1)' where id = 2"), /check/);
  await db.query("update artworks set portfolio_url = null where id = 2");
});
await ok("감광 배율은 휘도 상한을 넘지 않게 계산된다", async () => {
  for (const s of await as("anon", "select * from surfaces where artwork_id is not null")) {
    const want = Math.min(1, s.limit_cd * Math.PI * s.width * s.height / (s.lumens * s.apl * s.reflectance));
    assert.ok(Math.abs(s.dimming - want) < 0.001, `면 ${s.id}: ${s.dimming} != ${want}`);
  }
});
await ok("방문객은 면·가게·걸린 작품·공모·놓인 굿즈를 읽고 기록은 못 읽는다", async () => {
  assert.equal((await as("anon", "select * from surfaces")).length, 9);
  assert.equal((await as("anon", "select * from shops")).length, 6);
  assert.equal((await as("anon", "select * from artworks")).length, 3);
  assert.equal((await as("anon", "select * from calls")).length, 2);
  assert.equal((await as("anon", "select * from goods")).length, 1);
  for (const t of ["coupons", "visits", "applications", "shop_applications"]) await denied("anon", `select * from ${t}`);
  await denied("anon", "update shops set open = false where id = 1");
});
await ok("방문은 찍을 때마다 쌓이고, 관리자는 골목 간 동선만 본다", async () => {
  // D1: 골목1(면 1) → 골목1(면 2) → 골목2 → 골목3 → 골목1, D2: 골목1 → 골목2
  for (const [d, s] of [[D1, 1], [D1, 2], [D1, 4], [D1, 7], [D1, 1], [D2, 1], [D2, 4]]) await as("anon", "select record_visit($1, $2)", [s, d]);
  assert.equal((await as("admin", "select * from visits")).length, 7);
  assert.equal((await as("admin", "select count(distinct device_id)::int n from visits"))[0].n, 2);
  const flows = (await as("admin", "select * from alley_flows()")).map(r => `${r.from_alley.at(-1)}>${r.to_alley.at(-1)}:${r.moves}`);
  assert.deepEqual(flows, ["1>2:2", "2>3:1", "3>1:1"]);
  await denied("anon", "select * from alley_flows()");
  await fails("shop1", "select * from alley_flows()", "관리자만");
});
await ok("할인권: 받기, 다시 받기, 남의 기기, 쓰기, 두 번 쓰기", async () => {
  const [a] = await as("anon", "select * from claim_coupon(1, 1, $1)", [D1]);
  const [b] = await as("anon", "select * from claim_coupon(2, 1, $1)", [D1]);
  assert.equal(a.id, b.id);
  await fails("anon", "select redeem_coupon($1, $2)", "찾을 수 없습니다", [a.id, D2]);
  const [u] = await as("anon", "select * from redeem_coupon($1, $2)", [a.id, D1]);
  assert.ok(u.used_at);
  await fails("anon", "select redeem_coupon($1, $2)", "이미 사용한", [a.id, D1]);
  assert.equal((await as("anon", "select * from my_coupons($1)", [D1])).length, 1);
  assert.equal(await as("anon", "select * from my_coupons($1)", [D2]), 0);
});
await ok("가게는 자기 가게의 오늘 사용 수만 본다", async () => {
  assert.equal((await as("shop1", "select shop_used_today() n"))[0].n, 1);
  assert.equal((await as("shop3", "select shop_used_today() n"))[0].n, 0);
  assert.equal(await as("shop1", "select * from coupons"), 0);
  await denied("anon", "select shop_used_today()");
});
await ok("가게는 자기 가게의 지금 열어요만 바꾼다", async () => {
  const before = (await as("anon", "select open_at from shops where id = 1"))[0].open_at;
  assert.equal(await as("shop1", "update shops set open = false where id = 1"), 1);
  assert.equal(await as("shop1", "update shops set open = false where id = 3"), 0);
  await denied("shop1", "update shops set name = 'x' where id = 1");
  await denied("shop1", "update shops set owner_id = null where id = 1");
  const after = (await as("anon", "select open_at from shops where id = 1"))[0].open_at;
  assert.ok(after > before, "open_at이 갱신되지 않음");
});
await ok("닫은 가게의 할인권은 받지도 쓰지도 못한다", async () => {
  await fails("anon", "select claim_coupon(1, 1, $1)", "문을 닫았습니다", [D2]);
  const [c] = await as("anon", "select * from claim_coupon(1, 2, $1)", [D2]);
  await as("admin", "update shops set open = false where id = 2");
  await fails("anon", "select redeem_coupon($1, $2)", "문을 닫았습니다", [c.id, D2]);
});
await ok("가게 참여 신청은 자기 가게만, 할인 내용 없이는 안 된다", async () => {
  const q = (id, d) => `insert into shop_applications (shop_id, discount, start_time, end_time) values (${id}, '${d}', '19:30', '24:00')`;
  assert.equal(await as("shop1", q(1, "만두 10% 할인")), 1);
  await denied("shop1", q(3, "만두 10% 할인"));
  await fails("shop1", q(1, " "), "discount");
  assert.equal(await as("shop1", "update shop_applications set status = '승인'"), 0);
  assert.ok(await as("admin", "update shop_applications set status = '승인'") >= 1);
});
const newCall = "insert into calls (kind, title, theme, alley, starts_on, ends_on, deadline) values ('전시', '새 공모', '빛', '창동 골목 3', '2027-02-01', '2027-02-14', '2099-01-31') returning id";
await ok("공모는 관리자만 열고 마감한다", async () => {
  await denied("anon", newCall);
  await denied("artist1", newCall);
  await denied("shop1", newCall);
  const [c] = await as("admin", newCall);
  assert.ok(c.id > 100);
  assert.equal(await as("artist1", "update calls set status = '마감' where id = 1"), 0);
  assert.equal(await as("admin", `update calls set status = '마감' where id = ${c.id}`), 1);
});
const submit = (artist, verdict, call = 1) => as("service_role", "select * from submit_application($1, '', '', 'https://x/a.jpg', null, $2, $3)", [U[artist], verdict, call]);
const fit = "select * from confirm_fit($1, $2, '[{\"x\":0,\"y\":0},{\"x\":1,\"y\":0},{\"x\":1,\"y\":1},{\"x\":0,\"y\":1}]', 0.9)";
await ok("전시 지원은 서버만 저장하고, 모집 중인 전시 공모에만 된다", async () => {
  await fails("artist1", "select submit_application(null,'','','',null,'pass',1)", "permission denied");
  await denied("artist1", "insert into artworks (title, artist_name, image_url, verdict) values ('a','a','a','pass')");
  const [a] = await submit("artist1", "pass"), [b] = await submit("artist2", "unchecked");
  assert.deepEqual([a.status, a.surface_id, b.status], ["접수", null, "확인 필요"]);
  await fails("service_role", "select submit_application($1, '', '', 'x', null, 'pass', 2)", "모집 중인 전시 공모가 아닙니다", [U.artist1]);
  const closed = (await as("admin", "select id from calls where status = '마감'"))[0].id;
  await fails("service_role", "select submit_application($1, '', '', 'x', null, 'pass', $2)", "모집 중인 전시 공모가 아닙니다", [U.artist1, closed]);
  assert.equal((await as("artist1", "select * from applications")).length, 1);
  assert.equal((await as("admin", "select * from applications")).length, 2);
  assert.equal((await as("anon", "select * from artworks")).length, 3, "걸리기 전 작품이 방문객에게 보임");
});
await ok("송출은 관리자만, 선정된 작품만 한다. 작가는 직접 걸지 못한다", async () => {
  const [a, b] = (await as("admin", "select * from applications order by id")).map(x => x.artwork_id);
  await fails("admin", fit, "선정된 작품만 송출합니다", [5, a]);   // 아직 선정 전
  assert.equal(await as("artist1", "update applications set status = '선정', surface_id = 5"), 0);
  assert.equal(await as("admin", "update applications set status = '선정', surface_id = 5 where artwork_id = $1", [a]), 1);
  await fails("artist1", fit, "송출은 관리자만 합니다", [5, a]);   // 선정된 자기 작품도 작가는 못 건다
  await fails("admin", fit, "선정된 작품만 송출합니다", [6, b]);   // 선정되지 않은 작품
  await denied("anon", fit, [5, a]);
  const [s] = await as("admin", fit, [5, a]);
  assert.equal(s.artwork_id, a);
  assert.equal((await as("artist1", "select status from applications"))[0].status, "전시");
  assert.equal((await as("anon", "select * from artworks")).length, 4, "건 작품이 방문객에게 보이지 않음");
  await as("admin", "update applications set status = '탈락' where artwork_id = $1", [b]);
});
const addGoods = call => `insert into goods (call_id, maker_name, title, image_url) values (${call}, '작가 b1', '달 배지', 'https://x/g.jpg')`;
await ok("굿즈는 굿즈 작가만 굿즈 공모에 내고, 관리자가 선정해 가게에 놓는다", async () => {
  await denied("artist1", addGoods(2));
  await denied("shop1", addGoods(2));
  await denied("maker1", addGoods(1));                                     // 전시 공모
  await denied("maker1", `insert into goods (call_id, maker_id, maker_name, title, image_url) values (2, '${U.artist1}', 'x', 'x', 'x')`);
  assert.equal(await as("maker1", addGoods(2)), 1);
  const [g] = await as("maker1", "select * from goods where id > 100");
  assert.equal(g.maker_id, U.maker1);
  assert.equal((await as("anon", "select * from goods")).length, 1, "심사 전 굿즈가 방문객에게 보임");
  assert.equal(await as("maker1", `update goods set status = '선정' where id = ${g.id}`), 0);
  assert.equal(await as("admin", `update goods set status = '선정', shop_id = 5, stock = 30 where id = ${g.id}`), 1);
  assert.equal((await as("anon", "select * from goods")).length, 2);
});
await ok("면 끄기와 시계는 관리자만", async () => {
  assert.equal(await as("artist1", "update surfaces set stopped = true where id = 1"), 0);
  assert.equal(await as("admin", "update surfaces set stopped = true where id = 1"), 1);
  await denied("admin", "update surfaces set artwork_id = null where id = 1");
  assert.equal(await as("shop1", "update control set crowd = 5"), 0);
  assert.equal(await as("admin", "update control set crowd = 5"), 1);
});
await ok("골목과 빛길: 누구나 읽고, 배정은 관리자만", async () => {
  const [a] = await as("anon", "select score from alleys where name = '창동 골목 1'");
  assert.equal(a.score, 70);
  await fails("service_role", "insert into shops (id, name, alley) values (99, 'x', '없는 골목')", "foreign key");
  const add = "insert into light_routes (alley, starts_on, ends_on, reason) values ('창동 골목 1', '2026-12-18', '2026-12-31', '인파 가깝고 어두움')";
  await denied("shop1", add);
  assert.equal(await as("admin", add), 1);
  assert.equal((await as("anon", "select * from light_routes")).length, 1);
});
await ok("초기화는 관리자만, seed 직후와 같아진다", async () => {
  await fails("shop1", "select reset_demo()", "관리자만");
  await as("admin", "select reset_demo()");
  const surf = await as("admin", "select artwork_id, stopped from surfaces order by id");
  assert.deepEqual(surf.map(r => r.artwork_id), [1, null, null, 2, null, null, 3, null, null]);
  assert.ok(surf.every(r => !r.stopped));
  assert.ok((await as("admin", "select open from shops")).every(r => r.open));
  assert.deepEqual((await as("admin", "select id, status from calls order by id")).map(r => [r.id, r.status]), [[1, "모집"], [2, "모집"]]);
  assert.deepEqual((await as("admin", "select id, shop_id, stock from goods")).map(r => [r.id, r.shop_id, r.stock]), [[1, 3, 20]]);
  for (const t of ["visits", "coupons", "applications", "shop_applications", "light_routes"]) assert.equal(await as("admin", `select * from ${t}`), 0);
});
// 본선 시연 데이터(db/bonseon.sql). 팀 검사가 끝난 뒤에 넣는다(팀 검사는 seed 줄 수를 그대로 센다).
await db.exec(sql("bonseon.sql"));
await ok("본선 데이터: 골목 5·장비 81·작품 314·가게 15·굿즈 12가 들어가고 초기화해도 남으며, 주문·작가·신청은 서버만 본다", async () => {
  const count = async (t, w = "code is not null") => (await db.query(`select count(*)::int n from ${t} where ${w}`)).rows[0].n;
  const all = () => Promise.all(["alleys", "surfaces", "artworks", "shops", "goods"].map(t => count(t)));
  assert.deepEqual(await all(), [5, 81, 314, 15, 12]);
  const hung = await count("surfaces", "code is not null and artwork_id is not null");
  assert.equal(hung, await count("surface_slots", "slot = 1"));
  await as("admin", "select reset_demo()");
  assert.deepEqual(await all(), [5, 81, 314, 15, 12]);
  assert.equal(await count("surfaces", "code is not null and artwork_id is not null"), hung);
  assert.equal((await db.query("select commission from orders where code = 'LOS-1201'")).rows[0].commission, 1800);
  for (const t of ["artists", "orders", "order_items", "artist_applications"]) await denied("anon", `select * from ${t}`);
  assert.equal((await as("anon", "select * from surface_slots")).length, 314);
});
await ok("비회원 주문: 연락처·주소·배송 현황은 서버만 보고, 배송 단계는 네 가지뿐이다", async () => {
  assert.equal((await db.query("select status from orders where code = 'LOS-1201'")).rows[0].status, "결제완료");
  await db.query("insert into orders (code, at, buyer_mode, buyer_name, total, phone, address) values ('LOS-T1', now(), '비회원', '홍*동', 1000, '01012345678', '서울 도봉구')");
  await assert.rejects(db.query("update orders set status = '취소' where code = 'LOS-T1'"));
  await db.query("update orders set status = '배송중', tracking = 'CJ 1' where code = 'LOS-T1'");
  for (const r of ["anon", "authenticated"]) await denied(r, "select phone, address from orders");
  await db.query("delete from orders where code = 'LOS-T1'");
});
console.log(`${n}건 모두 통과`);
