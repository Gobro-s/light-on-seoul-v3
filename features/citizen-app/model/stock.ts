// 남은 수량. 화면(장바구니 칸)과 서버(주문 받을 때)가 같이 쓴다.
import { goodsById, workById, type Order, type Work } from "@/entities/bonseon/data";

/** 한 줄에 담을 수 있는 최대 수(서버도 20개까지만 받음) */
export function maxQty(id: string, orders: Order[] = []) {
  const work = workById(id);
  if (work) return Math.max(0, editionSize(work) - soldCount(orders, id));
  return Math.min(20, goodsById(id)?.onlineStock ?? 0);
}

/** "원화 1점" "판화 에디션 20점"에서 점 수 */
export function editionSize(work: Work) {
  return Number(work.edition.match(/(\d+)점/)?.[1] ?? 1);
}

export function soldCount(orders: Order[], id: string) {
  return orders.reduce((n, o) => n + o.items.reduce((m, i) => m + (i.id === id ? i.qty : 0), 0), 0);
}
