// 시연 단추(live_events)를 원래 DB 표에도 옮겨 적는다. 화면은 지금처럼 시연 상태를 읽고, DB 표에는 같은 결과가 남는다.
// 옮겨 적기가 실패해도 시연은 멈추지 않는다(로그만 남김). 서버 키로만 부른다(live-server.ts).
import { alleyById, applications, shopById, workById } from "@/entities/bonseon/data";
import type { createAdminClient } from "@/shared/supabase/admin";
import { refilledOf, type LiveEvent, type LiveState } from "./live-server";

type Db = ReturnType<typeof createAdminClient>;

const QUARTER = "2027-1"; // db/bonseon.sql 접수와 같은 분기
const STATUS = { pass: "통과", fix: "보완", reject: "탈락" } as const;
const TRACK = { prep: "예비", youth: "청년" } as const;
const SEED_APPS = applications.map((a) => a.id);
/** 송출로 만든 작품 줄의 code 앞머리. 초기화 때 이것만 지운다 */
const HUNG = "hung-";

const check = (what: string) => ({ error }: { error: { message: string } | null }) => {
  if (error) throw new Error(`${what}: ${error.message}`);
};

export async function mirrorLive(db: Db, event: LiveEvent, prev: LiveState, next: LiveState) {
  try {
    await write(db, event, prev, next);
  } catch (e) {
    console.warn("시연 기록을 DB 표에 옮기지 못했습니다.", e instanceof Error ? e.message : e);
  }
}

async function write(db: Db, event: LiveEvent, prev: LiveState, next: LiveState) {
  switch (event.type) {
    case "apply": {
      const a = next.applications.at(-1);
      if (!a || prev.applications.some((p) => p.id === a.id)) return;
      return db.from("artist_applications").upsert({
        code: a.id, quarter: QUARTER, name: a.name, kind: a.kind === "exhibit" ? "전시" : "굿즈",
        alley: alleyById(a.alleyId)?.name ?? null, claimed_track: a.claimedTrack ? TRACK[a.claimedTrack] : null,
        age: a.age || null, first_show: a.firstShow ?? null, solo_shows: a.soloShows, proof: a.proof, note: a.title,
      }).then(check("지원"));
    }
    case "decide":
      return db.from("artist_applications").update({ status: STATUS[event.result] }).eq("code", event.applicationId).then(check("심사"));
    case "gacha":
    case "threshold": {
      const id = event.shopId;
      return db.from("shops").update({ gacha_given: next.gachaGiven[id], gacha_threshold: next.thresholds[id] }).eq("code", id).then(check("뽑기"));
    }
    case "refill": {
      // DB shops.gacha_stock = 처음 재고 + 채워 넣은 수(지급 수는 gacha_given에 따로)
      const shop = shopById(event.shopId);
      if (!shop) return;
      return db.from("shops").update({ gacha_stock: shop.gachaStock + refilledOf(next, shop.id) }).eq("code", shop.id).then(check("재고 채우기"));
    }
    case "editWork":
      return db.from("artworks").update({ description: { ko: next.workEdits[event.workId] } }).eq("code", event.workId).then(check("작품 설명"));
    case "theme":
      return db.from("alleys").update({ theme: next.themes[event.alleyId] }).eq("code", event.alleyId).then(check("테마"));
    case "hang":
      return hang(db, event.deviceId, next);
    case "reset":
      return reset(db, prev);
  }
}

/** 송출: 장비가 지금 비추는 작품(surfaces.artwork_id)을 통과 작품으로 바꾸고, 내리면 원래 작품으로 */
async function hang(db: Db, deviceId: string, next: LiveState) {
  const appId = next.hung?.[deviceId];
  const fresh = appId ? next.applications.find((a) => a.id === appId) : undefined; // 시연 중 낸 접수
  const seed = appId ? applications.find((a) => a.id === appId) : undefined; // 본선 데이터 접수(제목 칸 없음)
  const app = fresh ?? seed;
  let artworkId: number | null = null;
  if (app) {
    const code = await seedWorkOf(db, deviceId);
    const first = code ? workById(code) : undefined;
    const { data, error } = await db.from("artworks").upsert({
      code: HUNG + app.id, title: fresh?.works?.[0]?.title ?? fresh?.title ?? `${app.name} 작품`, artist_name: app.name, medium: "이미지",
      // shortcut: 접수에 그림 파일 칸이 아직 없어 그 장비 원래 작품 그림을 대표 그림으로 쓴다. 지원서 파일 올리기가 생기면 그 주소로
      image_url: first?.image ?? "/art/placeholder.png", description: { ko: fresh?.description ?? "" }, verdict: "pass",
    }, { onConflict: "code" }).select("id").single();
    if (error) throw new Error(`송출 작품: ${error.message}`);
    artworkId = data.id;
  } else {
    const { data } = await db.from("surface_slots").select("artwork_id, surfaces!inner(code)").eq("surfaces.code", deviceId).eq("slot", 1).maybeSingle();
    artworkId = data?.artwork_id ?? null;
  }
  await db.from("surfaces").update({ artwork_id: artworkId }).eq("code", deviceId).then(check("송출"));
}

/** 그 장비 1번 칸의 본선 작품 code */
async function seedWorkOf(db: Db, deviceId: string) {
  const { data } = await db.from("surface_slots").select("artworks(code), surfaces!inner(code)").eq("surfaces.code", deviceId).eq("slot", 1).maybeSingle();
  return (data?.artworks as unknown as { code: string } | null)?.code;
}

/** 초기화: 시연 중 바꾼 줄만 본선 값(entities/bonseon/data.ts)으로 되돌린다 */
async function reset(db: Db, prev: LiveState) {
  const jobs: PromiseLike<unknown>[] = [
    db.from("artist_applications").delete().not("code", "in", `(${SEED_APPS.map((c) => `"${c}"`).join(",")})`).then(check("지원 지우기")),
    db.from("artist_applications").update({ status: "접수" }).in("code", SEED_APPS).then(check("심사 되돌리기")),
  ];
  for (const id of Object.keys(prev.gachaGiven)) {
    const shop = shopById(id);
    if (shop && (prev.gachaGiven[id] !== shop.givenThisQuarter || prev.thresholds[id] !== shop.gachaThreshold || refilledOf(prev, id)))
      jobs.push(db.from("shops").update({ gacha_given: shop.givenThisQuarter, gacha_threshold: shop.gachaThreshold, gacha_stock: shop.gachaStock }).eq("code", id).then(check("뽑기 되돌리기")));
  }
  for (const id of Object.keys(prev.workEdits)) {
    const w = workById(id);
    if (w) jobs.push(db.from("artworks").update({ description: { ko: w.description } }).eq("code", id).then(check("작품 설명 되돌리기")));
  }
  for (const id of Object.keys(prev.themes)) {
    const a = alleyById(id);
    if (a) jobs.push(db.from("alleys").update({ theme: a.theme }).eq("code", id).then(check("테마 되돌리기")));
  }
  await Promise.all(jobs);
  // 송출을 내린 뒤에 송출용 작품 줄을 지운다(장비가 가리키고 있으면 artwork_id가 비므로 먼저 되돌림)
  await Promise.all(Object.keys(prev.hung ?? {}).map((d) => hang(db, d, { ...prev, hung: {} })));
  await db.from("artworks").delete().like("code", `${HUNG}%`).then(check("송출 작품 지우기"));
}
