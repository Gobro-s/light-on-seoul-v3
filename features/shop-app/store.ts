"use client";

import { useSyncExternalStore } from "react";

/** 이 기기에 기억하는 값(시연용, 로그인 없음). 기준 금액·지급 기록·재고 요청은 공유 상태(/api/live)에 둔다 */
export const keys = {
  shop: "los-shop",
};

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** 기억한 값. 서버에서 그릴 때는 null */
export function useStored(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null,
  );
}

export function setStored(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  listeners.forEach((l) => l());
}

const never = () => () => {};
/** 브라우저에서 그리는 중이면 true(기억한 값을 읽을 수 있음) */
export function useHydrated() {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

function everySecond(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
/** 지금 시각(초). 1초마다 다시 그린다. 장비가 바꾸는 작품을 기기끼리 맞추려고 벽시계를 쓴다 */
export function useNowSec() {
  return useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}
