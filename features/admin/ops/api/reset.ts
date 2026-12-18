"use server";
// 시연 초기화의 DB 쪽: 시연 중 실제 DB에 쌓인 방문·쿠폰·비회원 주문을 지운다. 본선 데이터(db/bonseon.sql)는 남긴다.
// db/schema.sql reset_demo()는 로그인한 관리자 권한(auth_role)으로만 돌고 옛 시험 데이터 줄을 고치므로 쓰지 않는다.
import { getMe } from "@/features/auth/api/me";
import { createAdminClient } from "@/shared/supabase/admin";

/** db/bonseon.sql이 넣은 주문 번호. 이 주문은 리포트·배송 화면의 바탕이라 지우지 않는다 */
const SEED_ORDERS = ["LOS-1201", "LOS-1202", "LOS-1203", "LOS-1204", "LOS-1205", "LOS-1206", "LOS-1207", "LOS-1208"];
const notSeed = `(${SEED_ORDERS.map((c) => `"${c}"`).join(",")})`;

export type ResetResult = { visits: number; coupons: number; orders: number };

export async function resetDemoDb(): Promise<ResetResult> {
  if ((await getMe())?.role !== "admin") throw new Error("관리자만 초기화할 수 있습니다.");
  const db = createAdminClient();
  // 주문 줄을 먼저 지워야 주문을 지울 수 있다(order_items → orders)
  const items = await db.from("order_items").delete().not("order_code", "in", notSeed);
  if (items.error) throw new Error("시연 주문을 지우지 못했습니다.");
  const [visits, coupons, orders] = await Promise.all([
    db.from("visits").delete({ count: "exact" }).not("id", "is", null),
    db.from("coupons").delete({ count: "exact" }).not("id", "is", null),
    db.from("orders").delete({ count: "exact" }).not("code", "in", notSeed),
  ]);
  if (visits.error || coupons.error || orders.error) throw new Error("시연 기록 일부를 지우지 못했습니다.");
  return { visits: visits.count ?? 0, coupons: coupons.count ?? 0, orders: orders.count ?? 0 };
}
