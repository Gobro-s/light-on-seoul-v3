"use client";

import { useSyncExternalStore } from "react";
import { catalogItem } from "@/entities/bonseon/data";
export { editionSize, maxQty, soldCount } from "./model/stock";

/** 이 기기(브라우저)에만 두는 시민 앱 상태. 주소창에는 아무것도 넣지 않는다 */
export type CartLine = { id: string; qty: number };

const KEY = { cart: "los-citizen-cart", orders: "los-citizen-orders", phone: "los-citizen-phone" } as const;
const NO_CART: CartLine[] = [];
const NO_ORDERS: string[] = [];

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
export const useMyOrderIds = () => useStored(KEY.orders, NO_ORDERS);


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

/** 이 기기에서 한 주문 번호와 주문할 때 쓴 연락처. 마이에서 배송 현황을 조회할 때 쓴다(이 기기에만 둔다) */
export function rememberOrder(orderId: string, phone: string) {
  write(KEY.orders, [...read(KEY.orders, NO_ORDERS), orderId]);
  write(KEY.phone, phone);
}
export const useMyPhone = () => useStored<string | null>(KEY.phone, null);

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
