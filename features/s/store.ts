"use client";

import { useSyncExternalStore } from "react";
import { catalogItem, isOpenAt, meters, type Shop } from "@/entities/bonseon/data";
import { serverNow } from "@/shared/demo/live";
export { editionSize, maxQty, soldCount } from "./model/stock";

/** 이 기기(브라우저)에만 두는 시민 앱 상태. 주소창에는 아무것도 넣지 않는다 */
export type CartLine = { id: string; qty: number };

const KEY = { cart: "los-citizen-cart" } as const;
const NO_CART: CartLine[] = [];

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    if (raw) value = JSON.parse(raw);
  } catch {}
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(value));
  listeners.forEach((l) => l());
}

/** 서버에서 그릴 때와 첫 화면에서는 undefined(아직 모름) */
function useStored<T>(key: string, fallback: T) {
  return useSyncExternalStore<T | undefined>(subscribe, () => read(key, fallback), () => undefined);
}


export const useCart = () => useStored(KEY.cart, NO_CART);


export function setCartQty(id: string, qty: number) {
  const cart = read(KEY.cart, NO_CART).filter((l) => l.id !== id);
  write(KEY.cart, qty > 0 ? [...cart, { id, qty }] : cart);
}

export function addToCart(id: string, qty: number, max: number) {
  const now = read(KEY.cart, NO_CART).find((l) => l.id === id)?.qty ?? 0;
  setCartQty(id, Math.min(max, now + qty));
}

export function clearCart() {
  write(KEY.cart, null);
}


export function cartLines(cart: CartLine[]) {
  return cart.flatMap((l) => {
    const item = catalogItem(l.id);
    return item ? [{ ...item, qty: l.qty }] : [];
  });
}


function onHashChange(l: () => void) {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
}

/** 주소 # 뒤 값(골목 ID 등). 서버에서는 빈 값 */
export function useHash() {
  return useSyncExternalStore(
    onHashChange,
    () => decodeURIComponent(location.hash.slice(1)),
    () => "",
  );
}

// 구독 함수를 밖에 둬야 다시 그릴 때마다 타이머를 새로 달지 않는다
function everySecond(l: () => void) {
  const id = setInterval(l, 1000);
  return () => clearInterval(id);
}

/** 1초마다 바뀌는 지금 시각(초). 서버에서는 0 */
export function useSeconds() {
  return useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}

/** 서버 기준 지금 분. 1분에 한 번만 바뀌어 초마다 다시 그리지 않는다. 서버 렌더에서는 null */
export function useServerMinute() {
  return useSyncExternalStore(everySecond, () => Math.floor(serverNow() / 60_000), () => null);
}

// 내 위치 [위도, 경도]: 처음 구독할 때 한 번 묻는다. undefined = 묻는 중, null = 거절·실패·지원 안 함
// ponytail: 한 번만 묻는다. 걸으면서 계속 바뀌어야 하면 watchPosition으로
let myPos: [number, number] | null | undefined;
let asked = false;
const posListeners = new Set<() => void>();
function onMyPosition(l: () => void) {
  posListeners.add(l);
  if (!asked) {
    asked = true;
    const done = (v: [number, number] | null) => {
      myPos = v;
      posListeners.forEach((f) => f());
    };
    if (!navigator.geolocation) done(null);
    else navigator.geolocation.getCurrentPosition((p) => done([p.coords.latitude, p.coords.longitude]), () => done(null), { maximumAge: 60_000, timeout: 10_000 });
  }
  return () => posListeners.delete(l);
}
export const useMyPosition = () => useSyncExternalStore(onMyPosition, () => myPos, () => undefined);

/** 영업 중인 가게 먼저, 그 안에서 가까운 순. 내 위치를 모르면 골목까지 거리(alleyM)로 */
export function useShopOrder<T extends Shop>(list: T[]) {
  const minute = useServerMinute();
  const me = useMyPosition();
  const at = minute === null ? null : new Date(minute * 60_000);
  const rows = list
    .map((shop) => ({ shop, open: at && isOpenAt(shop, at), m: me ? Math.round(meters(me, [shop.lat, shop.lng])) : null }))
    .sort((a, b) => Number(b.open) - Number(a.open) || (a.m ?? a.shop.alleyM) - (b.m ?? b.shop.alleyM));
  return { rows, located: me };
}

/** 350m, 1.2km */
export const distanceText = (m: number) => (m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`);

/** 목록 위에 붙이는 정렬 안내 */
export const orderNote = (located: [number, number] | null | undefined) =>
  located ? "지금 영업 중인 가게부터, 내 위치에서 가까운 순서입니다." : "지금 영업 중인 가게부터, 골목에서 가까운 순서입니다.";
