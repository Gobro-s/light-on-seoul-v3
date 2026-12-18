import { seedOrders, works, shops, shopById, type Order, type OrderItem } from "@/entities/bonseon/data";
import { createAdminClient } from "@/shared/supabase/admin";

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
  /** 운영사가 확정한 이번 분기 우수작가(작품 ID) */
  soloPicks: string[];
};

type Stamp = { at?: string };
export type LiveEvent = Stamp &
  (
    | { type: "order"; buyer: Order["buyer"]; items: OrderItem[] }
    | { type: "scan"; workId: string; deviceKey: string }
    | { type: "gacha"; shopId: string }
    | { type: "decide"; applicationId: string; result: "pass" | "fix" | "reject" }
    | { type: "solo"; workIds: string[] }
    | { type: "reset" }
  );

declare global {
  var losLive: LiveState | undefined;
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
  };
}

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
        { id: `LOS-${String(1200 + s.orders.length + 1)}`, at, buyer: { ...event.buyer, name: event.buyer.name.slice(0, 20) }, items, total },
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
      if (given - shop.givenThisQuarter >= shop.gachaStock) throw new Error("뽑기 재고가 없습니다.");
      s.gachaGiven = { ...s.gachaGiven, [shop.id]: given + 1 };
      return s;
    }
    case "decide":
      s.decisions = { ...s.decisions, [event.applicationId]: event.result };
      return s;
    case "solo":
      s.soloPicks = event.workIds.slice(0, 10);
      return s;
  }
}

const db = process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL ? createAdminClient() : null;
let warned = false;

/** 쌓인 이벤트를 다시 계산. 표가 아직 없으면 null */
// ponytail: 읽을 때마다 전부 다시 계산. 이벤트가 수천 개를 넘으면 스냅숏 표를 둘 것
async function fromDb(): Promise<LiveState | null> {
  if (!db) return null;
  const { data, error } = await db.from("live_events").select("event").order("id");
  if (error) {
    if (!warned) console.warn("[live] live_events를 읽지 못해 서버 메모리를 씁니다:", error.message);
    warned = true;
    return null;
  }
  let s = initial("db");
  for (const row of data) {
    try {
      s = step(s, row.event as LiveEvent);
    } catch {
      // 저장 뒤 규칙이 바뀌어 맞지 않는 이벤트는 건너뛴다
    }
  }
  return s;
}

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
  return next;
}
