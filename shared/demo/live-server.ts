import {
  alleys, alleyById, applications, gachaLeft, artistById, devices, FEE, seedOrders, SLOTS_PER_DEVICE, works, workById, shops, shopById,
  type Application, type Order, type OrderItem,
} from "@/entities/bonseon/data";
import { createAdminClient } from "@/shared/supabase/admin";
import { mirrorLive } from "./mirror";

/**
 * 다섯 화면이 함께 보는 시연 상태.
 * 비밀 키와 live_events 표(db/live.sql)가 있으면 Supabase에 이벤트를 쌓고 읽을 때 처음부터 다시 계산한다.
 * 없으면 서버 메모리(재시작하면 처음으로).
 */
export type LiveState = {
  revision: number;
  /** 어디에 저장되는지: db = Supabase, memory = 서버 메모리 */
  store?: "db" | "memory";
  orders: Order[];
  /** 작품별 누적 QR 스캔(같은 폰은 작품당 하루 1회만 더함) */
  scans: Record<string, number>;
  /** 오늘 이미 센 폰: `${workId}:${deviceKey}:${날짜}` */
  scannedToday: string[];
  /** 가게별 이번 분기 가챠 지급 수 */
  gachaGiven: Record<string, number>;
  /** 공모 심사 판정: 접수 ID → 통과·보완·탈락 */
  decisions: Record<string, "pass" | "fix" | "reject">;
  /** 운영사가 확정한 이번 분기 우수작가(작가 ID) */
  soloPicks: string[];
  /** 작가 화면에서 새로 낸 다음 분기 공모 접수(최근 100건). 이름·연락처는 가린 값 */
  applications: LiveApplication[];
  /** 작가가 고친 작품 설명: 작품 ID → 설명 */
  workEdits: Record<string, string>;
  /** 상인 화면 뽑기 지급 기록(최근 300건) */
  gachaLog: { shopId: string; amount: number; at: string }[];
  /** 가게별 뽑기 기준 금액 */
  thresholds: Record<string, number>;
  /** 상인이 서울시에 낸 재고 요청(가게마다 1건) */
  restocks: { shopId: string; at: string }[];
  /** 운영사가 채워 넣은 뽑기 재고 */
  refills: { shopId: string; amount: number; at: string }[];
  /** 서울시가 정한 골목 테마: 골목 ID → 테마 */
  themes: Record<string, string>;
  /** 서울시가 다음 분기 공모를 열었는지 */
  callOpen: boolean;
  /** 골목별 고보판 설치 단계(0~4, 4 = 설치 끝) */
  gobo: Record<string, number>;
  /** 송출: 장비 ID → 그 장비에 건 통과 접수 ID(운영사가 고보판·장비 화면에서 건다) */
  hung: Record<string, string>;
  /** 통과한 접수의 참가비 결제(토스 테스트): 접수 ID → 금액·때·수단. 서버 결제 승인만 쓴다 */
  feesPaid: Record<string, { amount: number; at: string; method: string }>;
};

/** 시연 중 들어온 공모 접수. 운영사 심사 목록에 data.ts 접수와 함께 뜬다 */
export type LiveApplication = Application & {
  at: string;
  /** 낸 사람: 작가 계정 ID, 계정이 없으면 기기 표시 */
  owner: string;
  phone?: string;
  title: string;
  /** 전시 작가만: 조명 1대에 올릴 작품(최대 4점). 예전 접수는 title 하나만 */
  works?: { title: string }[];
  description: string;
  price: number;
  fee: number;
  /** 굿즈만: 만들 수 있는 수량 */
  qty: number;
};

type Stamp = { at?: string };
export type LiveEvent = Stamp &
  (
    | { type: "order"; buyer: Order["buyer"]; items: OrderItem[]; code?: string }
    | { type: "scan"; workId: string; deviceKey: string }
    | { type: "gacha"; shopId: string; amount: number }
    | { type: "decide"; applicationId: string; result: "pass" | "fix" | "reject" }
    | { type: "solo"; artistIds: string[] }
    | { type: "apply"; application: Omit<LiveApplication, "id" | "at"> }
    | { type: "editWork"; workId: string; description: string }
    | { type: "threshold"; shopId: string; amount: number }
    | { type: "restock"; shopId: string }
    | { type: "refill"; shopId: string }
    | { type: "theme"; alleyId: string; theme: string }
    | { type: "openCall" }
    | { type: "gobo"; alleyId: string; step: number }
    | { type: "hang"; deviceId: string; applicationId: string | null }
    | { type: "feePaid"; applicationId: string; amount: number; method: string }
    | { type: "reset" }
  );

declare global {
  var losLive: LiveState | undefined;
  /** DB 이벤트로 계산해 둔 상태. 읽을 때 새 이벤트만 더한다 */
  var losLiveDb: { state: LiveState; lastId: number; firstId: number | null } | undefined;
}

function initial(store: LiveState["store"]): LiveState {
  return {
    revision: 1,
    store,
    orders: seedOrders,
    scans: Object.fromEntries(works.map((w) => [w.id, w.scans])),
    scannedToday: [],
    gachaGiven: Object.fromEntries(shops.map((s) => [s.id, s.givenThisQuarter])),
    decisions: {},
    soloPicks: [],
    applications: [],
    workEdits: {},
    gachaLog: [],
    thresholds: Object.fromEntries(shops.map((s) => [s.id, s.gachaThreshold])),
    restocks: [],
    refills: [],
    themes: Object.fromEntries(alleys.map((a) => [a.id, a.theme])),
    callOpen: false,
    gobo: {},
    hung: {},
    feesPaid: {},
  };
}

/** 글은 잘라서, 숫자는 0~max 정수로 */
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max).trim();
const int = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0));

/** 서울 시각 "YYYY-MM-DD HH:MM" */
const seoulNow = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 16).replace("T", " ");

/** 이벤트 하나를 적용한 새 상태. 잘못된 입력이면 한국어 오류를 던진다 */
function step(prev: LiveState, event: LiveEvent): LiveState {
  if (event.type === "reset") return initial(prev.store);
  const s = { ...prev, revision: prev.revision + 1 };
  const at = event.at ?? seoulNow();
  switch (event.type) {
    case "order": {
      const items = event.items.filter((i) => i.qty > 0 && i.qty <= 20).slice(0, 20);
      if (!items.length) throw new Error("담은 상품이 없습니다.");
      const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
      s.orders = [
        ...s.orders,
        { id: event.code?.slice(0, 20) ?? `LOS-${String(1200 + s.orders.length + 1)}`, at, buyer: { ...event.buyer, name: event.buyer.name.slice(0, 20) }, items, total },
      ].slice(-300);
      return s;
    }
    case "scan": {
      if (!(event.workId in s.scans)) throw new Error("없는 작품입니다.");
      const key = `${event.workId}:${event.deviceKey.slice(0, 64)}:${at.slice(0, 10)}`;
      if (s.scannedToday.includes(key)) return prev;
      s.scannedToday = [...s.scannedToday, key].slice(-5000);
      s.scans = { ...s.scans, [event.workId]: s.scans[event.workId] + 1 };
      return s;
    }
    case "gacha": {
      const shop = shopById(event.shopId);
      if (!shop) throw new Error("없는 가게입니다.");
      const given = s.gachaGiven[shop.id];
      if (gachaLeft(shop, given, refilledOf(s, shop.id)) <= 0) throw new Error("뽑기 재고가 없습니다.");
      const amount = int(event.amount, 100_000_000);
      if (amount < s.thresholds[shop.id]) throw new Error("결제 금액이 뽑기 기준 금액보다 적습니다.");
      s.gachaGiven = { ...s.gachaGiven, [shop.id]: given + 1 };
      s.gachaLog = [...s.gachaLog, { shopId: shop.id, amount, at }].slice(-300);
      return s;
    }
    case "threshold": {
      if (!shopById(event.shopId)) throw new Error("없는 가게입니다.");
      const amount = int(event.amount, 10_000_000);
      if (amount < 1000) throw new Error("기준 금액은 1,000원 이상으로 적어 주세요.");
      s.thresholds = { ...s.thresholds, [event.shopId]: amount };
      return s;
    }
    case "restock": {
      if (!shopById(event.shopId)) throw new Error("없는 가게입니다.");
      if (s.restocks.some((r) => r.shopId === event.shopId)) return prev;
      s.restocks = [...s.restocks, { shopId: event.shopId, at }];
      return s;
    }
    case "refill": {
      // 운영사가 처음 재고만큼 다시 채운다. 재고 요청이 있으면 처리한 것으로 지운다
      const shop = shopById(event.shopId);
      if (!shop) throw new Error("없는 가게입니다.");
      const amount = shop.gachaStock - gachaLeft(shop, s.gachaGiven[shop.id], refilledOf(s, shop.id));
      if (amount <= 0) throw new Error("재고가 이미 가득 찼습니다.");
      s.refills = [...(s.refills ?? []), { shopId: shop.id, amount, at }].slice(-300);
      s.restocks = s.restocks.filter((r) => r.shopId !== shop.id);
      return s;
    }
    case "apply": {
      const a = event.application;
      const exhibit = a.kind === "exhibit";
      if (exhibit && !alleyById(a.alleyId)) throw new Error("전시할 골목을 골라 주세요.");
      if (exhibit && a.claimedTrack !== "prep" && a.claimedTrack !== "youth") throw new Error("갈래를 골라 주세요.");
      // 전시 작가는 작품 목록(최대 4점)으로 낸다. 예전 접수(title 하나)도 그대로 받는다
      const titles = exhibit && Array.isArray(a.works) ? a.works.map((w) => text(w?.title, 40)).filter(Boolean).slice(0, SLOTS_PER_DEVICE) : [];
      const title = text(a.title, 40) || titles[0] || "";
      if (!text(a.name, 20) || !title) throw new Error("이름과 제목을 적어 주세요.");
      const last = Number(s.applications.at(-1)?.id.slice(1) ?? applications.length);
      s.applications = [
        ...s.applications,
        {
          id: `p${String(last + 1).padStart(2, "0")}`,
          at,
          owner: text(a.owner, 64),
          kind: exhibit ? ("exhibit" as const) : ("goods" as const),
          alleyId: exhibit ? a.alleyId : "",
          claimedTrack: exhibit ? a.claimedTrack : undefined,
          name: text(a.name, 20),
          phone: text(a.phone, 20) || undefined,
          age: int(a.age, 120),
          firstShow: text(a.firstShow, 60) || undefined,
          soloShows: int(a.soloShows, 9),
          proof: text(a.proof, 200) || "제출한 파일 없음",
          title,
          works: titles.length ? titles.map((t) => ({ title: t })) : undefined,
          description: text(a.description, 500),
          price: int(a.price, 100_000_000),
          fee: int(a.fee, FEE),
          qty: exhibit ? 0 : int(a.qty, 10_000),
        },
      ].slice(-100);
      return s;
    }
    case "editWork": {
      if (!workById(event.workId)) throw new Error("없는 작품입니다.");
      const description = text(event.description, 500);
      if (!description) throw new Error("설명을 적어 주세요.");
      s.workEdits = { ...s.workEdits, [event.workId]: description };
      return s;
    }
    case "theme": {
      if (!alleyById(event.alleyId)) throw new Error("없는 골목입니다.");
      const theme = text(event.theme, 30);
      if (!theme) throw new Error("테마를 적어 주세요.");
      s.themes = { ...s.themes, [event.alleyId]: theme };
      return s;
    }
    case "gobo":
      if (!alleyById(event.alleyId)) throw new Error("없는 골목입니다.");
      s.gobo = { ...s.gobo, [event.alleyId]: int(event.step, 4) };
      return s;
    case "hang": {
      const device = devices.find((d) => d.id === event.deviceId);
      if (!device) throw new Error("없는 장비입니다.");
      const hung = { ...(s.hung ?? {}) };
      if (event.applicationId === null) {
        delete hung[device.id];
      } else {
        const app = [...s.applications, ...applications].find((a) => a.id === event.applicationId);
        if (!app || app.kind !== "exhibit") throw new Error("없는 전시 접수입니다.");
        if (s.decisions[app.id] !== "pass") throw new Error("심사를 통과한 작품만 걸 수 있습니다.");
        if (app.alleyId !== device.alleyId) throw new Error("지원한 골목의 장비에만 걸 수 있습니다.");
        for (const [k, v] of Object.entries(hung)) if (v === app.id) delete hung[k];   // 한 접수는 장비 하나에만
        hung[device.id] = app.id;
      }
      s.hung = hung;
      return s;
    }
    case "openCall":
      if (s.callOpen) return prev;
      s.callOpen = true;
      return s;
    case "feePaid": {
      if (s.decisions[event.applicationId] !== "pass") throw new Error("심사를 통과한 접수만 참가비를 냅니다.");
      if (s.feesPaid?.[event.applicationId]) return prev;
      s.feesPaid = { ...s.feesPaid, [event.applicationId]: { amount: int(event.amount, FEE * 4), at, method: text(event.method, 20) } };
      return s;
    }
    case "decide":
      s.decisions = { ...s.decisions, [event.applicationId]: event.result };
      return s;
    case "solo":
      s.soloPicks = event.artistIds.filter((id) => artistById(id)?.kind === "exhibit").slice(0, 10);
      return s;
  }
  // 모르는 종류를 그냥 두면 undefined가 상태로 저장되어 모든 화면의 공유 상태가 초기값으로 돌아간다(12-19 운영에서 실제로 남)
  throw new Error("입력 형식을 확인해 주세요.");
}

const db = process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL ? createAdminClient() : null;
let warned = false;

type Row = { id: number; event: LiveEvent };

// 저장 뒤 규칙이 바뀌어 맞지 않는 이벤트는 건너뛴다
const replay = (s: LiveState, rows: Row[]) =>
  rows.reduce((acc, r) => {
    try {
      return step(acc, r.event) ?? acc;
    } catch {
      return acc;
    }
  }, s);

let reading: Promise<LiveState | null> | null = null;

/** 쌓인 이벤트로 만든 상태. 표가 아직 없으면 null. 동시에 온 요청(화면마다 1.5초 폴링)은 DB 읽기 한 번을 같이 쓴다 */
function fromDb(): Promise<LiveState | null> {
  return (reading ??= readDb().finally(() => (reading = null)));
}

async function readDb(): Promise<LiveState | null> {
  if (!db) return null;
  const c = globalThis.losLiveDb;
  // 지난번 뒤의 새 이벤트와 맨 앞 id를 병렬로 묻는다. 맨 앞 id가 바뀌었으면 초기화(reset)로 지워진 것이라 처음부터 계산
  const [newer, head] = await Promise.all([
    db.from("live_events").select("id, event").gt("id", c?.lastId ?? 0).order("id"),
    db.from("live_events").select("id").order("id").limit(1),
  ]);
  const error = newer.error ?? head.error;
  if (error) {
    if (!warned) console.warn("[live] live_events를 읽지 못해 서버 메모리를 씁니다:", error.message);
    warned = true;
    return null;
  }
  const rows = (newer.data ?? []) as Row[];
  const keep = c?.state && (c.firstId === null || c.firstId === (head.data?.[0]?.id ?? null));
  // 초기화 뒤 남은 줄은 모두 지난번 lastId보다 뒤에 쓰였으므로 rows만으로 처음부터 계산할 수 있다
  const state = replay(keep ? c.state : initial("db"), rows);
  globalThis.losLiveDb = {
    state,
    lastId: rows.at(-1)?.id ?? (keep ? c.lastId : 0),
    firstId: (keep ? c.firstId : null) ?? rows[0]?.id ?? null,
  };
  return state;
}

/** 그 가게에 채워 넣은 수 합계 */
export const refilledOf = (s: Pick<LiveState, "refills">, shopId: string) =>
  (s.refills ?? []).filter((r) => r.shopId === shopId).reduce((sum, r) => sum + r.amount, 0);

const memory = () => (globalThis.losLive ??= initial("memory"));

export async function liveState(): Promise<LiveState> {
  return (await fromDb()) ?? memory();
}

export async function applyLive(input: LiveEvent): Promise<LiveState> {
  const event = { ...input, at: seoulNow() } as LiveEvent;
  const current = await fromDb();
  if (!current) return (globalThis.losLive = step(memory(), event));
  const next = step(current, event); // 검사만 하고, 저장은 이벤트로
  const { error } =
    event.type === "reset"
      ? await db!.from("live_events").delete().gte("id", 0)
      : next === current
        ? { error: null }
        : await db!.from("live_events").insert({ event });
  if (error) throw new Error("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (next !== current) await mirrorLive(db!, event, current, next); // 원래 DB 표에도 같은 결과를 남김(실패해도 시연은 계속)
  return next;
}
