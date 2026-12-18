import { useState } from "react";
import { sendLive, useLive, type LiveEvent, type LiveState } from "@/shared/demo/live";
import {
  alleys, artists, catalogItem, feeDue, seedOrders, shareIndex, shops, split, works,
  type Application, type Order,
} from "@/entities/bonseon/data";

/** 첫 응답 전 화면에 둘 값(서버 시연 상태의 처음과 같음) */
const seed: LiveState = {
  revision: 0,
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
  themes: Object.fromEntries(alleys.map((a) => [a.id, a.theme])),
  callOpen: false,
};

/** useLive + 보낸 직후 결과를 바로 보이기(다음 2초 읽기를 기다리지 않음) */
export function useOpsLive() {
  const polled = useLive();
  const [mine, setMine] = useState<{ state: LiveState; basis: LiveState | null } | null>(null);
  const live =
    mine && (!polled || polled === mine.basis || mine.state.revision >= polled.revision) ? mine.state : polled ?? seed;
  async function send(event: LiveEvent) {
    const state = await sendLive(event);
    setMine({ state, basis: polled });
    return state;
  }
  return { live, loaded: !!polled || !!mine, send };
}

/** 구매자 이름 가리기. 이미 가린 이름(정*원)은 그대로 */
export function mask(name: string) {
  const c = [...name.trim()];
  if (name.includes("*") || c.length < 2) return name;
  if (c.length === 2) return `${c[0]}*`;
  return c[0] + "*".repeat(c.length - 2) + c.at(-1);
}

export const feeTotal = artists.reduce((sum, a) => sum + feeDue(a), 0);
export const feePayers = artists.filter((a) => feeDue(a) > 0).length;

export const salesOf = (orders: Order[]) => orders.reduce((sum, o) => sum + o.total, 0);
export const commissionOf = (orders: Order[]) => orders.reduce((sum, o) => sum + split(o.total).ops, 0);

/** 주문 품목을 작가별로 모아 90/10으로 나눔 */
export function settlement(orders: Order[]) {
  const by = new Map<string, { artistId: string; kind: "work" | "goods"; qty: number; amount: number }>();
  for (const o of orders) {
    for (const line of o.items) {
      const item = catalogItem(line.id);
      if (!item) continue;
      const row = by.get(item.artistId) ?? { artistId: item.artistId, kind: item.kind, qty: 0, amount: 0 };
      row.qty += line.qty;
      row.amount += line.price * line.qty;
      by.set(item.artistId, row);
    }
  }
  return [...by.values()].map((r) => ({ ...r, ...split(r.amount) })).sort((a, b) => b.amount - a.amount);
}

export function itemsText(o: Order) {
  return o.items.map((l) => `${catalogItem(l.id)?.name ?? l.id}\u00a0×\u00a0${l.qty}`).join(", ");
}

export const newestFirst = (orders: Order[]) => [...orders].sort((a, b) => b.at.localeCompare(a.at));

/** 장비 안 비율 순위(높은 순). shareIndex 1.0 = 그 장비 평균 */
export function ranked(scans: Record<string, number>) {
  const idx = shareIndex(scans);
  return works
    .map((w) => ({ work: w, scans: scans[w.id] ?? 0, index: idx[w.id] ?? 0 }))
    .sort((a, b) => b.index - a.index || b.scans - a.scans);
}

/** 공모 갈래 판정 제안. 예비 = 발표 이력 없음, 청년 = 만 39세 이하 · 첫 발표 있음 · 개인전 2회 미만 */
export function suggestTrack(a: Application) {
  if (a.kind === "goods") return { label: "굿즈 작가", reason: "상품 사진으로 테마와 완성도를 확인합니다.", ok: true };
  if (!a.firstShow) return { label: "예비작가", reason: "발표 이력이 없습니다.", ok: true, track: "prep" as const };
  if (a.age > 39) return { label: "대상 아님", reason: `만 ${a.age}세로 만 39세를 넘습니다.`, ok: false };
  if (a.soloShows >= 2) return { label: "대상 아님", reason: `개인전이 ${a.soloShows}회로 2회 이상입니다.`, ok: false };
  return { label: "청년작가", reason: `만 ${a.age}세, 첫 발표 있음, 개인전 ${a.soloShows}회입니다.`, ok: true, track: "youth" as const };
}

export const decisionLabel = { pass: "통과", fix: "보완", reject: "탈락" } as const;
