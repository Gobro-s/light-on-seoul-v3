"use server";
// 구매. 가입 없이 이름·연락처·주소만 받는다(12-19 결정). 카드 결제는 시연이라 없다.
// 연락처·주소는 DB orders에만 두고(서버만 읽음), 공개 상태(/api/live)에는 가린 이름·연락처만 보낸다.
import { catalogItem, type OrderItem } from "@/entities/bonseon/data";
import { applyLive, liveState } from "@/shared/demo/live-server";
import { randomInt } from "node:crypto";
import { createAdminClient } from "@/shared/supabase/admin";
import { maxQty } from "../model/stock";

export type ShipStatus = "결제완료" | "배송준비" | "배송중" | "배송완료";
export type GuestOrder = {
  code: string;
  at: string;
  total: number;
  items: OrderItem[];
  address: string;
  status: ShipStatus;
  tracking: string | null;
};
type Result<T> = { ok: true; value: T } | { ok: false; error: string; field?: "name" | "phone" | "address" };

const digitsOf = (v: string) => v.replace(/\D/g, "");
const maskName = (n: string) => { const c = [...n.trim()]; return c.length <= 1 ? "*" : c[0] + "*".repeat(c.length - 2) + (c.length > 2 ? c.at(-1) : "*"); };
const maskPhone = (d: string) => `${d.slice(0, 3)}-****-${d.slice(-4)}`;

export async function placeGuestOrder(input: { name: string; phone: string; address: string; items: { id: string; qty: number }[] }): Promise<Result<GuestOrder>> {
  const name = String(input.name ?? "").trim().slice(0, 20);
  const phone = digitsOf(String(input.phone ?? ""));
  const address = String(input.address ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!name) return { ok: false, field: "name", error: "받는 분 이름을 적어 주십시오." };
  if (!/^01\d{8,9}$/.test(phone)) return { ok: false, field: "phone", error: "010으로 시작하는 휴대폰 번호를 적어 주십시오." };
  if (address.length < 5) return { ok: false, field: "address", error: "받을 주소를 동·호수까지 적어 주십시오." };

  // 값은 화면이 보낸 것을 믿지 않고 서버 목록에서 다시 매긴다
  const live = await liveState();
  const items: OrderItem[] = [];
  for (const raw of (Array.isArray(input.items) ? input.items : []).slice(0, 20)) {
    const item = catalogItem(String(raw?.id));
    const qty = Math.floor(Number(raw?.qty));
    if (!item || !(qty >= 1 && qty <= 20)) return { ok: false, error: "장바구니를 다시 확인해 주십시오." };
    if (!(item.price > 0)) return { ok: false, error: `${item.name}은 판매하지 않는 작품입니다.` };
    if (qty > maxQty(item.id, live.orders)) return { ok: false, error: `${item.name}의 남은 수량이 부족합니다.` };
    items.push({ id: item.id, qty, price: item.price });
  }
  if (!items.length) return { ok: false, error: "담은 상품이 없습니다." };
  const total = items.reduce((n, i) => n + i.price * i.qty, 0);

  const db = createAdminClient();
  for (let tries = 0; tries < 3; tries++) {
    const at = new Date();
    const code = newCode(at);
    const { error } = await db.from("orders").insert({ code, at: at.toISOString(), buyer_mode: "비회원", buyer_name: maskName(name), total, phone, address });
    if (error?.code === "23505") continue; // 번호가 겹치면 다시 뽑는다
    if (error) {
      console.error("주문 저장 실패", error.message);
      return { ok: false, error: "주문을 저장하지 못했습니다. 잠시 뒤 다시 눌러 주십시오." };
    }
    const lines = await db.from("order_items").insert(items.map(i => ({ order_code: code, item_code: i.id, qty: i.qty, price: i.price })));
    if (lines.error) {
      await db.from("orders").delete().eq("code", code); // 품목 없는 주문이 남지 않게
      console.error("주문 품목 저장 실패", lines.error.message);
      return { ok: false, error: "주문을 저장하지 못했습니다. 잠시 뒤 다시 눌러 주십시오." };
    }
    // 운영사·작가 시연 화면(주문과 정산)이 읽는 공개 상태에도 더한다. 가린 이름·연락처만
    await applyLive({ type: "order", code, buyer: { mode: "guest", name: maskName(name), phone: maskPhone(phone) }, items })
      .catch(e => console.warn("공개 상태에 주문을 더하지 못했습니다", e));
    return { ok: true, value: { code, at: seoul(at), total, items, address, status: "결제완료", tracking: null } };
  }
  return { ok: false, error: "주문 번호를 만들지 못했습니다. 다시 눌러 주십시오." };
}

/** 주문번호 "LOS-1219-7K4Q2M": 서울 날짜 + 헷갈리는 글자(0·O·1·I)를 뺀 32자 중 6자. 하루 약 10억 가지라 짐작하기 어렵다 */
const CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = (at: Date) => `LOS-${seoul(at).slice(5, 10).replace("-", "")}-${Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("")}`;

export type OrderLookup = Omit<GuestOrder, "address">;

/**
 * 주문 조회: 주문 번호만으로 배송 상태·품목·금액을 보여 준다(마이 목업). 연락처·주소는 돌려주지 않는다.
 * ponytail: 조회 횟수 제한 없음. 번호가 하루 약 10억 가지라 시연에선 충분, 실제 운영이면 IP당 조회 횟수를 막는다.
 */
export async function lookupOrder(code: string): Promise<Result<OrderLookup>> {
  const c = String(code ?? "").trim().toUpperCase().slice(0, 20);
  if (!c) return { ok: false, error: "주문번호를 적어 주십시오." };
  const { data, error } = await createAdminClient()
    .from("orders")
    .select("code, at, total, status, tracking, order_items(item_code, qty, price)")
    .eq("code", c)
    .maybeSingle();
  if (error) return { ok: false, error: "주문을 불러오지 못했습니다. 잠시 뒤 다시 해 주십시오." };
  if (!data) return { ok: false, error: "이 주문번호로 된 주문이 없습니다." };
  return {
    ok: true,
    value: {
      code: data.code, at: seoul(new Date(data.at)), total: data.total, status: data.status as ShipStatus, tracking: data.tracking,
      items: data.order_items.map(i => ({ id: i.item_code, qty: i.qty, price: i.price })),
    },
  };
}

/** 서울 시각 "YYYY-MM-DD HH:MM" */
function seoul(d: Date) {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
}
