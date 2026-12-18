"use client";

import { useEffect, useState } from "react";
import type { Alley, Shop } from "@/entities/bonseon/data";
import type { LiveApplication, LiveEvent, LiveState } from "./live-server";

export type { LiveApplication, LiveEvent, LiveState };

/** 이 페이지의 useLive들. 보낸 직후 받은 상태를 2초 읽기를 기다리지 않고 바로 넣는다 */
const pushes = new Set<(state: LiveState) => void>();
let pushed = 0;

/**
 * 다섯 화면이 함께 보는 시연 상태. 1.5초마다 서버에서 다시 읽는다(다른 기기에서 한 일이 2초 안에 보이게).
 * ponytail: 서버 메모리 하나라 Vercel 인스턴스가 여럿 뜨면 어긋날 수 있음. 실서비스는 DB로.
 */
export function useLive(intervalMs = 1500) {
  const [state, setState] = useState<LiveState | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => {
      const seq = pushed; // 읽는 사이 보낸 것이 있으면 이 (더 오래된) 응답은 버린다
      fetch("/api/live", { cache: "no-store" })
        .then((r) => r.json())
        .then((s: LiveState) => alive && seq === pushed && setState(s))
        .catch(() => {});
    };
    load();
    const id = setInterval(load, intervalMs);
    pushes.add(setState);
    return () => {
      alive = false;
      clearInterval(id);
      pushes.delete(setState);
    };
  }, [intervalMs]);
  return state;
}

export async function sendLive(event: LiveEvent): Promise<LiveState> {
  const r = await fetch("/api/live", { method: "POST", body: JSON.stringify(event) });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error ?? "처리하지 못했습니다.");
  pushed++;
  pushes.forEach((set) => set(body));
  return body;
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
