import { seedOrders, works, shops, type Order, type OrderItem } from "@/entities/bonseon/data";

/** 다섯 화면이 함께 보는 시연 상태. 서버 메모리라 재배포·서버 재시작 때 처음으로 돌아간다 */
export type LiveState = {
  revision: number;
  orders: Order[];
  /** 작품별 누적 QR 스캔(같은 폰은 작품당 하루 1회만 더함) */
  scans: Record<string, number>;
  /** 오늘 이미 센 폰: `${workId}:${deviceKey}` */
  scannedToday: string[];
  /** 가게별 이번 분기 가챠 지급 수 */
  gachaGiven: Record<string, number>;
  /** 공모 심사 판정: 접수 ID → 통과·보완·탈락 */
  decisions: Record<string, "pass" | "fix" | "reject">;
  /** 운영사가 확정한 이번 분기 우수작가(작품 ID) */
  soloPicks: string[];
};

export type LiveEvent =
  | { type: "order"; buyer: Order["buyer"]; items: OrderItem[] }
  | { type: "scan"; workId: string; deviceKey: string }
  | { type: "gacha"; shopId: string }
  | { type: "decide"; applicationId: string; result: "pass" | "fix" | "reject" }
  | { type: "solo"; workIds: string[] }
  | { type: "reset" };

declare global {
  var losLive: LiveState | undefined;
}

function initial(): LiveState {
  return {
    revision: 1,
    orders: seedOrders,
    scans: Object.fromEntries(works.map((w) => [w.id, w.scans])),
    scannedToday: [],
    gachaGiven: Object.fromEntries(shops.map((s) => [s.id, s.givenThisQuarter])),
    decisions: {},
    soloPicks: [],
  };
}

export function liveState() {
  return (globalThis.losLive ??= initial());
}

export function applyLive(event: LiveEvent): LiveState {
  const s = liveState();
  switch (event.type) {
    case "reset":
      globalThis.losLive = initial();
      return globalThis.losLive;
    case "order": {
      const items = event.items.filter((i) => i.qty > 0 && i.qty <= 20).slice(0, 20);
      if (!items.length) throw new Error("담은 상품이 없습니다.");
      const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
      const now = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
      s.orders = [
        ...s.orders,
        { id: `LOS-${String(1200 + s.orders.length + 1)}`, at: now, buyer: { ...event.buyer, name: event.buyer.name.slice(0, 20) }, items, total },
      ].slice(-300);
      break;
    }
    case "scan": {
      const key = `${event.workId}:${event.deviceKey.slice(0, 64)}`;
      if (!(event.workId in s.scans)) throw new Error("없는 작품입니다.");
      if (s.scannedToday.includes(key)) return s;
      s.scannedToday = [...s.scannedToday, key].slice(-5000);
      s.scans = { ...s.scans, [event.workId]: s.scans[event.workId] + 1 };
      break;
    }
    case "gacha":
      if (!(event.shopId in s.gachaGiven)) throw new Error("없는 가게입니다.");
      s.gachaGiven = { ...s.gachaGiven, [event.shopId]: s.gachaGiven[event.shopId] + 1 };
      break;
    case "decide":
      s.decisions = { ...s.decisions, [event.applicationId]: event.result };
      break;
    case "solo":
      s.soloPicks = event.workIds.slice(0, 10);
      break;
  }
  s.revision += 1;
  return s;
}
