"use client";

import { useEffect, useState } from "react";
import type { LiveEvent, LiveState } from "./live-server";

export type { LiveEvent, LiveState };

/**
 * 다섯 화면이 함께 보는 시연 상태. 2초마다 서버에서 다시 읽는다.
 * ponytail: 서버 메모리 하나라 Vercel 인스턴스가 여럿 뜨면 어긋날 수 있음. 실서비스는 DB로.
 */
export function useLive(intervalMs = 2000) {
  const [state, setState] = useState<LiveState | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/live", { cache: "no-store" })
        .then((r) => r.json())
        .then((s: LiveState) => alive && setState(s))
        .catch(() => {});
    load();
    const id = setInterval(load, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [intervalMs]);
  return state;
}

export async function sendLive(event: LiveEvent): Promise<LiveState> {
  const r = await fetch("/api/live", { method: "POST", body: JSON.stringify(event) });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error ?? "처리하지 못했습니다.");
  return body;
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
