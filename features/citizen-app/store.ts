"use client";

import { useSyncExternalStore } from "react";
import { catalogItem, goodsById, workById, type Order, type Work } from "@/entities/bonseon/data";

/** 이 기기(브라우저)에만 두는 시민 앱 상태. 주소창에는 아무것도 넣지 않는다 */
export type Session = { mode: "guest" | "member" };
export type CartLine = { id: string; qty: number };

const KEY = { session: "los-citizen-session", cart: "los-citizen-cart", orders: "los-citizen-orders" } as const;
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

export const useSession = () => useStored<Session | null>(KEY.session, null);
export const setSession = (s: Session | null) => write(KEY.session, s);

export const useCart = () => useStored(KEY.cart, NO_CART);
export const useMyOrderIds = () => useStored(KEY.orders, NO_ORDERS);

/** 한 줄에 담을 수 있는 최대 수(서버도 20개까지만 받음) */
export function maxQty(id: string, orders: Order[] = []) {
  const work = workById(id);
  if (work) return Math.max(0, editionSize(work) - soldCount(orders, id));
  return Math.min(20, goodsById(id)?.onlineStock ?? 0);
}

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

export function rememberOrder(orderId: string) {
  write(KEY.orders, [...read(KEY.orders, NO_ORDERS), orderId]);
}

export function cartLines(cart: CartLine[]) {
  return cart.flatMap((l) => {
    const item = catalogItem(l.id);
    return item ? [{ ...item, qty: l.qty }] : [];
  });
}

/** 「원화 1점」「판화 에디션 20점」에서 점 수 */
export function editionSize(work: Work) {
  return Number(work.edition.match(/(\d+)점/)?.[1] ?? 1);
}

export function soldCount(orders: Order[], id: string) {
  return orders.reduce((n, o) => n + o.items.reduce((m, i) => m + (i.id === id ? i.qty : 0), 0), 0);
}

/** 운영사·작가 화면과 함께 보는 시연 메모리에는 가린 값만 보낸다. 예: 홍길동 → 홍*동 */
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

/** 주소 # 뒤 값(골목 ID 등). 서버에서는 빈 값 */
export function useHash() {
  return useSyncExternalStore(
    (l) => {
      window.addEventListener("hashchange", l);
      return () => window.removeEventListener("hashchange", l);
    },
    () => decodeURIComponent(location.hash.slice(1)),
    () => "",
  );
}

/** 1초마다 바뀌는 지금 시각(초). 서버에서는 0 */
export function useSeconds() {
  return useSyncExternalStore(
    (l) => {
      const id = setInterval(l, 1000);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}
