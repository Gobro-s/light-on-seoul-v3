"use client";

import { useSyncExternalStore } from "react";
import type { NavTab } from "@/shared/ui";
import { deviceKey, type LiveState } from "@/shared/demo/live";
import {
  applications,
  artists,
  artistById,
  goods,
  goodsById,
  seedOrders,
  shareIndex,
  works,
  worksOf,
  type Artist,
  type Work,
} from "@/entities/bonseon/data";

// ───────── 시연 계정: 예비작가 a001, 도봉로150다길(r1) 첫 청년작가, 굿즈 작가 b01
const firstYouth = artists.find((a) => a.alleyId === "r1" && a.track === "youth")!;
export const demoAccounts = [artistById("a001")!, firstYouth, artistById("b01")!];

// ───────── 이 기기에 기억하는 값(localStorage). 진짜 인증은 없음
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** undefined = 아직 모름(서버 그리기), null = 없음 */
export function useStored(key: string) {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => undefined);
}

export function store(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  listeners.forEach((cb) => cb());
}

export const ACCOUNT_KEY = "los-artist";

// ───────── 하단 메뉴
// ponytail: 「상품」 아이콘이 shared/ui에 없어 굿즈 작가 탭은 「재고」 아이콘·이름을 씀. 아이콘이 생기면 여기만 바꿈
export function artistTabs(a: Artist | null): NavTab[] {
  return [
    ["홈", "/artist"],
    ["신청", "/artist/apply"],
    a?.kind === "goods" ? ["재고", "/artist/goods"] : ["작품", "/artist/works"],
    ["정산", "/artist/settle"],
    ["마이", "/artist/my"],
  ];
}

// ───────── 내 작품·상품
export function myWorks(a: Artist) {
  return works.filter((w) => w.artistId === a.id);
}
export function myGoods(a: Artist) {
  return goods.filter((g) => g.artistId === a.id);
}
export function myItemIds(a: Artist) {
  return a.kind === "goods" ? myGoods(a).map((g) => g.id) : myWorks(a).map((w) => w.id);
}

const seedIds = new Set(seedOrders.map((o) => o.id));

/**
 * 판매 수와 판매액. 작품은 주문(live.orders)에서 센다.
 * 굿즈는 data.ts의 onlineSold(이번 분기 지난 주문까지 센 값)에 시연 중 새 주문만 더한다.
 * ponytail: onlineSold가 seedOrders를 포함한다고 가정. 주문 표가 DB로 가면 주문만 센다
 */
export function salesOf(itemId: string, live: LiveState | null) {
  const orders = live?.orders ?? seedOrders;
  const g = goodsById(itemId);
  let qty = g ? g.onlineSold : 0;
  let amount = g ? g.onlineSold * g.price : 0;
  const lines: { orderId: string; at: string; buyer: string; qty: number; price: number }[] = [];
  for (const o of orders) {
    for (const it of o.items) {
      if (it.id !== itemId) continue;
      lines.push({ orderId: o.id, at: o.at, buyer: o.buyer.name, qty: it.qty, price: it.price });
      if (g && seedIds.has(o.id)) continue;
      qty += it.qty;
      amount += it.qty * it.price;
    }
  }
  return { qty, amount, lines };
}

/** 장비 안·골목 안 순위. 순위는 장비 안 비율(shareIndex)로 매긴다 */
export function rankOf(work: Work, scans: Record<string, number>) {
  const idx = shareIndex(scans);
  const byIdx = (a: Work, b: Work) => idx[b.id] - idx[a.id];
  const onDevice = works.filter((w) => w.deviceId === work.deviceId).sort(byIdx);
  const inAlley = worksOf(work.alleyId).sort(byIdx);
  return {
    index: idx[work.id] ?? 0,
    deviceRank: onDevice.findIndex((w) => w.id === work.id) + 1,
    deviceSize: onDevice.length,
    alleyRank: inAlley.findIndex((w) => w.id === work.id) + 1,
    alleySize: inAlley.length,
  };
}

// ───────── 공모 신청
export const decisionLabel = { pass: "통과", fix: "보완 요청", reject: "탈락" } as const;

/** 공유 상태에 낸 접수의 주인: 작가 계정 ID, 계정이 없으면 이 기기 표시(브라우저에서만 부름) */
export const ownerOf = (a: Artist | null) => a?.id ?? deviceKey();

/** 다음 분기 신청 현황: 운영사가 받은 접수(data.ts, 이름으로 잇는 시연용)와 공유 상태에 낸 것. 판정은 운영사 decide */
export function applicationsOf(a: Artist | null, owner: string, live: LiveState | null) {
  const status = (id: string) => {
    const d = live?.decisions[id];
    return d ? decisionLabel[d] : "심사 중";
  };
  const fromData = a
    ? applications
        .filter((p) => p.name === a.name)
        .map((p) => ({ id: p.id, kind: p.kind, alleyId: p.alleyId, track: p.claimedTrack, title: undefined as string | undefined, status: status(p.id) }))
    : [];
  const sent = (live?.applications ?? [])
    .filter((p) => p.owner === owner)
    .map((p) => ({ id: p.id, kind: p.kind, alleyId: p.alleyId || undefined, track: p.claimedTrack, title: p.title as string | undefined, status: status(p.id) }));
  return [...fromData, ...sent];
}
