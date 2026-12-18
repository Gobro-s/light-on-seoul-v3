"use client";

import { useSyncExternalStore } from "react";
import { applications, gachaLeft, type Alley, type Shop } from "@/entities/bonseon/data";
import type { LiveApplication, LiveEvent, LiveState } from "./live-server";

export type { LiveApplication, LiveEvent, LiveState };

/*
 * 다섯 화면이 함께 보는 시연 상태. 페이지에 폴링 하나만 돌려 모든 useLive가 같은 상태를 나눠 쓴다.
 * 1.5초마다 서버에서 다시 읽고(다른 기기에서 한 일이 2초 안에 보이게), 바뀐 게 없으면 다시 그리지 않는다. 탭이 가려져 있으면 쉰다.
 * ponytail: 서버 메모리·DB 이벤트 기반이라 실서비스는 DB 구독(Realtime)으로.
 */
let shared: LiveState | null = null;
let sharedText = "";
let pushed = 0; // 읽는 사이 보낸 것이 있으면 그 (더 오래된) 응답은 버린다
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function publish(text: string) {
  if (text === sharedText) return;
  sharedText = text;
  shared = JSON.parse(text) as LiveState;
  listeners.forEach((l) => l());
}

let skew = 0; // 서버 시계 - 이 기기 시계(ms). 폴링 응답의 Date 헤더로 맞춘다(1초 단위)
/** 서버 기준 지금(ms). 기기 시계가 틀려도 가게 영업 여부를 서버 시각으로 본다. 첫 응답 전에는 기기 시계 */
export const serverNow = () => Date.now() + skew;

function load() {
  if (document.hidden) return;
  const seq = pushed;
  fetch("/api/live", { cache: "no-store" })
    .then((r) => {
      const at = Date.parse(r.headers.get("date") ?? "");
      if (at) skew = at - Date.now();
      return r.ok ? r.text() : Promise.reject(r.status);
    })
    .then((text) => seq === pushed && publish(text))
    .catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    load();
    timer = setInterval(load, 1500);
    document.addEventListener("visibilitychange", load);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", load);
  };
}

export function useLive() {
  return useSyncExternalStore(subscribe, () => shared, () => null);
}

export async function sendLive(event: LiveEvent): Promise<LiveState> {
  const r = await fetch("/api/live", { method: "POST", body: JSON.stringify(event) });
  const text = await r.text();
  const body = JSON.parse(text);
  if (!r.ok) throw new Error(body.error ?? "처리하지 못했습니다.");
  pushed++;
  publish(text);
  return shared!;
}

/**
 * 송출: 이 장비에 운영사가 건 통과 작품이 있으면 그 작가 이름과 slot번째 작품 제목.
 * 그림은 접수 때 파일을 공유 상태에 싣지 않으므로 예시 그림(public/s/art)을 쓴다.
 */
export function hungAt(deviceId: string, slot: number, live: LiveState | null) {
  const id = live?.hung?.[deviceId];
  if (!id) return null;
  const app = [...(live?.applications ?? []), ...applications].find((a) => a.id === id);
  if (!app) return null;
  const sent = app as Partial<LiveApplication>;
  const titles = sent.works?.map((w) => w.title) ?? (sent.title ? [sent.title] : []);
  return { name: app.name, title: titles[(slot - 1) % titles.length] || "새 작품", image: `/s/art/${String(((slot - 1) % 18) + 1).padStart(2, "0")}.jpg` };
}

/** 서울시가 정한 골목 테마. 공유 상태를 읽기 전이면 데이터 값 */
export const themeOf = (alley: Alley, live: LiveState | null) => live?.themes[alley.id] ?? alley.theme;

/** 장비 안내 칸 글. 3번 칸(골목 테마 안내)은 바뀐 테마를 쓴다 */
export const slideText = (t: { alleyId: string; slot: number; text: string }, live: LiveState | null) =>
  (t.slot === 3 && live?.themes[t.alleyId]) || t.text;

/** 가게 뽑기 기준 금액. 공유 상태를 읽기 전이면 데이터 값 */
export const thresholdOf = (shop: Shop, live: LiveState | null) => live?.thresholds[shop.id] ?? shop.gachaThreshold;

/** 공유 상태에는 가린 값만 보낸다. 예: 홍길동 → 홍*동 */
export function maskName(name: string) {
  const n = [...name.trim()];
  if (n.length <= 1) return "*";
  if (n.length === 2) return `${n[0]}*`;
  return `${n[0]}${"*".repeat(n.length - 2)}${n.at(-1)}`;
}

/** 010-1234-5678 → 010-****-5678 */
export function maskPhone(phone: string) {
  const d = phone.replace(/\D/g, "");
  return `${d.slice(0, 3)}-****-${d.slice(-4)}`;
}

/** 이 기기 표시(하루 1회 집계용). 로그인 없이 브라우저마다 하나 */
export function deviceKey() {
  const k = "los-device";
  let v = localStorage.getItem(k);
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem(k, v);
  }
  return v;
}

/** 그 가게 뽑기 남은 재고(채워 넣은 수 포함). live가 없으면 처음 재고 */
export function stockOf(shop: Shop, live: LiveState | null) {
  if (!live) return shop.gachaStock;
  const refilled = (live.refills ?? []).filter((r) => r.shopId === shop.id).reduce((sum, r) => sum + r.amount, 0);
  return gachaLeft(shop, live.gachaGiven[shop.id] ?? shop.givenThisQuarter, refilled);
}
