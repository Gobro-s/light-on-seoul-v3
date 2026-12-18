"use client";
import { useEffect, useState } from "react";
import { Button, Dialog, Tag } from "@/shared/ui";
import { claimCoupon, myCoupons, redeemCoupon } from "../api/coupons";
import { getDeviceId } from "../model/device";
import type { Coupon, Shop } from "../model/types";
import s from "./coupon.module.css";

/** 가까운 문 연 가게와 할인권 받기·쓰기. 받은 할인권은 기기 번호로 DB에 남아 새로 고쳐도 그대로다. (요구사항 V-2~V-4) */
export function ShopCoupons({ surfaceId, shops }: { surfaceId: number; shops: Shop[] }) {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [using, setUsing] = useState<{ coupon: Coupon; shop: Shop } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    myCoupons(getDeviceId()).then(setCoupons).catch(() => setError("받은 할인권을 불러오지 못했습니다. 새로 고쳐 주세요."));
  }, []);

  const put = (c: Coupon) => setCoupons(list => [...(list ?? []).filter(x => x.id !== c.id), c]);

  async function claim(shop: Shop) {
    setBusy(shop.id);
    setError("");
    try {
      put(await claimCoupon(surfaceId, shop.id, getDeviceId()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "할인권을 받지 못했습니다.");
    } finally {
      setBusy(null);
    }
  }

  async function redeem() {
    if (!using) return;
    setError("");
    try {
      put(await redeemCoupon(using.coupon.id, getDeviceId()));
      setUsing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "할인권을 쓰지 못했습니다.");
      setUsing(null);
    }
  }

  return (
    <section className={s.card} aria-labelledby="shops-title">
      <h2 id="shops-title" className={s.sectionTitle}>걸어서 5분, 지금 문 연 가게</h2>
      {error && <p role="alert" className={s.error}>{error}</p>}
      {shops.length === 0 && <p className={s.muted}>지금 근처에 문 연 가게가 없습니다.</p>}
      <ul className={s.shopList}>
        {shops.map(shop => {
          const coupon = coupons?.find(c => c.shop_id === shop.id);
          return (
            <li key={shop.id} className={s.shop}>
              <div className={s.shopInfo}>
                <p className={s.shopName}>
                  {shop.name} {shop.voucher && <Tag tone="muted">달빛상품권</Tag>}
                </p>
                <p className={s.muted}>걸어서 {shop.minutes}분 · {shop.discount}</p>
              </div>
              {!coupon && (
                <Button size="small" disabled={coupons === null || busy === shop.id} onClick={() => claim(shop)}>
                  {busy === shop.id ? "받는 중" : "할인권 받기"}
                </Button>
              )}
              {coupon && !coupon.used_at && (
                <Button size="small" mode="outlined" onClick={() => setUsing({ coupon, shop })}>쓰기</Button>
              )}
              {coupon?.used_at && <Tag tone="inverse">사용 완료</Tag>}
            </li>
          );
        })}
      </ul>
      <Dialog open={using !== null} title="할인권 쓰기" onClose={() => setUsing(null)}>
        {using && (
          <div className={s.dialogBody}>
            <p className={s.shopName}>{using.shop.name}</p>
            <p>{using.shop.discount}</p>
            <p className={s.muted}>가게 직원에게 이 화면을 보여 준 뒤 눌러 주세요. 한 번 쓰면 다시 쓸 수 없습니다.</p>
            <Button full onClick={redeem}>사용하기</Button>
          </div>
        )}
      </Dialog>
    </section>
  );
}
