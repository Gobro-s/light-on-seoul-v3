"use server";
// 비회원 주문의 배송 현황. 운영사(관리자 계정)만 읽고 바꾼다. 받는 분 연락처·주소가 있어 서버 키로 읽되 역할을 먼저 확인한다.
import { getMe } from "@/features/auth/api/me";
import type { ShipStatus } from "@/features/citizen-app/api/orders";
import { createAdminClient } from "@/shared/supabase/admin";

export type Shipping = { status: ShipStatus; tracking: string | null; phone: string | null; address: string | null };
const STATUSES: ShipStatus[] = ["결제완료", "배송준비", "배송중", "배송완료"];

async function adminOnly() {
  if ((await getMe())?.role !== "admin") throw new Error("관리자만 볼 수 있습니다.");
  return createAdminClient();
}

export async function listShipping(): Promise<Record<string, Shipping>> {
  const { data, error } = await (await adminOnly()).from("orders").select("code, status, tracking, phone, address");
  if (error) throw new Error("배송 현황을 불러오지 못했습니다.");
  return Object.fromEntries(data.map(o => [o.code, { status: o.status as ShipStatus, tracking: o.tracking, phone: o.phone, address: o.address }]));
}

export async function setShipping(code: string, status: ShipStatus, tracking: string): Promise<void> {
  if (!STATUSES.includes(status)) throw new Error("배송 단계를 다시 골라 주십시오.");
  const { error } = await (await adminOnly())
    .from("orders")
    .update({ status, tracking: tracking.trim().slice(0, 60) || null })
    .eq("code", String(code).slice(0, 20));
  if (error) throw new Error("배송 현황을 바꾸지 못했습니다.");
}
