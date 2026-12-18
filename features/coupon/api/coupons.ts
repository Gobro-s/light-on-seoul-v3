// 브라우저에서 부르는 방문객 함수. 모두 DB 함수(security definer)라 기기 번호로 자기 것만 다룬다.
import { createClient } from "@/shared/supabase/client";
import type { Coupon } from "../model/types";

const db = () => createClient();

export async function recordVisit(surfaceId: number, deviceId: string) {
  const { error } = await db().rpc("record_visit", { p_surface: surfaceId, p_device: deviceId });
  if (error) throw error;
}

export async function myCoupons(deviceId: string): Promise<Coupon[]> {
  const { data, error } = await db().rpc("my_coupons", { p_device: deviceId });
  if (error) throw error;
  return data as Coupon[];
}

export async function claimCoupon(surfaceId: number, shopId: number, deviceId: string): Promise<Coupon> {
  const { data, error } = await db().rpc("claim_coupon", { p_surface: surfaceId, p_shop: shopId, p_device: deviceId });
  if (error) throw new Error(error.message);
  return data as Coupon;
}

export async function redeemCoupon(couponId: string, deviceId: string): Promise<Coupon> {
  const { data, error } = await db().rpc("redeem_coupon", { p_coupon: couponId, p_device: deviceId });
  if (error) throw new Error(error.message);
  return data as Coupon;
}
