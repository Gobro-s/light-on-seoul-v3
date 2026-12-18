"use server";
// 구매. 가입 없이 이름·연락처·주소만 받는다(12-19 결정). 결제는 토스페이먼츠 테스트 결제(features/payment).
// 연락처·주소는 DB orders에만 두고(서버만 읽음), 공개 상태(/api/live)에는 가린 이름·연락처만 보낸다.
import { catalogItem, type OrderItem } from "@/entities/bonseon/data";
import { applyLive, liveState } from "@/shared/demo/live-server";
import { randomInt } from "node:crypto";
import { createAdminClient } from "@/shared/supabase/admin";
import { maxQty } from "../model/stock";
import { confirmPayment, openDraft, signDraft, type Draft, type Paid } from "@/features/payment/api/toss";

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

type Payload = { name: string; phone: string; address: string; items: OrderItem[] };
type OrderInput = { name: string; phone: string; address: string; items: { id: string; qty: number }[] };

/** 받는 분·연락처·주소를 확인하고, 값과 남은 수량은 화면이 보낸 것을 믿지 않고 서버 목록에서 다시 매긴다 */
async function checkOrder(input: OrderInput): Promise<Result<Payload & { total: number }>> {
  const name = String(input.name ?? "").trim().slice(0, 20);
  const phone = digitsOf(String(input.phone ?? ""));
  const address = String(input.address ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!name) return { ok: false, field: "name", error: "받는 분 이름을 적어 주십시오." };
  if (!/^01\d{8,9}$/.test(phone)) return { ok: false, field: "phone", error: "010으로 시작하는 휴대폰 번호를 적어 주십시오." };
  if (address.length < 5) return { ok: false, field: "address", error: "받을 주소를 동·호수까지 적어 주십시오." };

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
  return { ok: true, value: { name, phone, address, items, total: items.reduce((n, i) => n + i.price * i.qty, 0) } };
}

export type PayStart = { orderId: string; amount: number; orderName: string; token: string; customerName: string; phone: string };

/** 결제 준비: 주문 내용을 확인해 주문번호와 서명한 준비표를 준다. 아직 저장하지 않는다(결제가 승인되면 finishGuestPayment가 저장) */
export async function prepareGuestPayment(input: OrderInput): Promise<Result<PayStart>> {
  const r = await checkOrder(input);
  if (!r.ok) return r;
  const { total, ...payload } = r.value;
  const code = newCode(new Date()); // "LOS-1219-7K4Q2M"(15자)는 토스 주문번호 규칙(10~64자, 영문·숫자·-)에 맞는다
  const first = catalogItem(payload.items[0].id)!.name;
  const orderName = payload.items.length > 1 ? `${first} 외 ${payload.items.length - 1}건` : first;
  try {
    const token = signDraft<Payload>({ orderId: code, amount: total, payload });
    return { ok: true, value: { orderId: code, amount: total, orderName, token, customerName: payload.name, phone: payload.phone } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "결제를 준비하지 못했습니다." };
  }
}

export type PaidOrder = GuestOrder & { paid: Paid | null };

/** 결제가 끝나 돌아오면: 준비표·금액 확인 → 토스 승인 → DB orders 저장 → 공개 상태에 더하기 */
export async function finishGuestPayment(input: { token: string; paymentKey: string; orderId: string; amount: number }): Promise<Result<PaidOrder>> {
  let draft: Draft<Payload>;
  try {
    draft = openDraft<Payload>(input.token, String(input.orderId), Number(input.amount));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "결제 정보를 확인하지 못했습니다." };
  }
  const code = draft.orderId;
  const db = createAdminClient();
  // 완료 화면을 새로 고치면 같은 결제로 다시 온다. 이미 저장했으면 그 주문을 돌려준다(토스는 같은 결제를 두 번 승인하지 않음)
  const saved = await db.from("orders").select("code, at, total, address, status, tracking").eq("code", code).maybeSingle();
  if (saved.data) {
    const o = saved.data;
    return { ok: true, value: { code, at: seoul(new Date(o.at)), total: o.total, items: draft.payload.items, address: o.address ?? "", status: o.status as ShipStatus, tracking: o.tracking, paid: null } };
  }

  let paid: Paid;
  try {
    paid = await confirmPayment(String(input.paymentKey), code, draft.amount);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "결제를 승인하지 못했습니다." };
  }

  const { name, phone, address, items } = draft.payload;
  const at = new Date();
  // shortcut: 승인 뒤 저장이 실패해도 결제를 자동 취소하지 않는다(테스트 결제라 돈이 빠지지 않음). 실제 결제를 받으면 결제 취소 API로 되돌린다
  const { error } = await db.from("orders").insert({ code, at: at.toISOString(), buyer_mode: "비회원", buyer_name: maskName(name), total: draft.amount, phone, address });
  if (error) {
    console.error("주문 저장 실패", error.message);
    return { ok: false, error: `결제는 되었지만 주문을 저장하지 못했습니다. 주문번호 ${code}로 문의해 주십시오.` };
  }
  const lines = await db.from("order_items").insert(items.map(i => ({ order_code: code, item_code: i.id, qty: i.qty, price: i.price })));
  if (lines.error) {
    await db.from("orders").delete().eq("code", code); // 품목 없는 주문이 남지 않게
    console.error("주문 품목 저장 실패", lines.error.message);
    return { ok: false, error: `결제는 되었지만 주문을 저장하지 못했습니다. 주문번호 ${code}로 문의해 주십시오.` };
  }
  // 운영사·작가 시연 화면(주문과 정산)이 읽는 공개 상태에도 더한다. 가린 이름·연락처만
  await applyLive({ type: "order", code, buyer: { mode: "guest", name: maskName(name), phone: maskPhone(phone) }, items })
    .catch(e => console.warn("공개 상태에 주문을 더하지 못했습니다", e));
  return { ok: true, value: { code, at: seoul(at), total: draft.amount, items, address, status: "결제완료", tracking: null, paid } };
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
