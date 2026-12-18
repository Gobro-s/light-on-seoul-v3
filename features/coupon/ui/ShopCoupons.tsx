"use client";
import { useEffect, useState } from "react";
import { Button, CouponTicket, Dialog, Tag } from "@/shared/ui";
import { claimCoupon, myCoupons, redeemCoupon } from "../api/coupons";
import { getDeviceId } from "../model/device";
import { scanTime } from "@/shared/demo/scan";
import type { Coupon, Shop, Surface } from "../model/types";
import s from "./coupon.module.css";

/** 방문 확인 쿠폰(QR 스캔 시각)과 그 쿠폰을 쓸 수 있는 가까운 가게. 받은 할인권은 기기 번호로 DB에 남아 새로 고쳐도 그대로다. (요구사항 V-2~V-4) */
export function ShopCoupons({ surface, shops }: { surface: Surface; shops: Shop[] }) {
  const surfaceId = surface.id;
  const where = `${surface.alley} 빛의 길 ${surface.seq}번째${surface.artwork ? ` · ${surface.artwork.title}` : ""}`;
  const [scanAt, setScanAt] = useState<Date | null>(null);
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [using, setUsing] = useState<{ coupon: Coupon; shop: Shop } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setScanAt(scanTime(String(surfaceId))); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽힌다
  }, [surfaceId]);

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

  if (shops.length === 0) {
    return (
      <section className={s.card}>
        <p className={s.muted}>지금 근처에 쿠폰을 쓸 수 있는 문 연 가게가 없습니다.</p>
      </section>
    );
  }

  return (
    <>
      {scanAt && <CouponTicket where={where} scanAt={scanAt} />}
      <section className={s.card} aria-labelledby="shops-title">
      <h2 id="shops-title" className={s.sectionTitle}>이 쿠폰을 쓸 수 있는 가게</h2>
      <p className={s.muted}>걸어서 5분 안, 지금 문 연 가게입니다.</p>
      {error && <p role="alert" className={s.error}>{error}</p>}
      <ul className={s.shopList}>
        {shops.map(shop => {
          const coupon = coupons?.find(c => c.shop_id === shop.id);
          return (
            <li key={shop.id} className={s.shop}>
              <div className={s.shopInfo}>
                <p className={s.shopName}>
                  {shop.name} {shop.voucher && <Tag tone="muted">달빛상품권</Tag>}
                </p>
                <p className={s.discount}>{shop.discount}</p>
                <p className={s.muted}>걸어서 {shop.minutes}분</p>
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
            {scanAt && <CouponTicket where={where} scanAt={scanAt} shop={using.shop} />}
            <p className={s.muted}>가게 직원에게 이 화면을 보여 준 뒤 눌러 주세요. 한 번 쓰면 다시 쓸 수 없습니다.</p>
            <Button full onClick={redeem}>사용하기</Button>
          </div>
        )}
      </Dialog>
      </section>
    </>
  );
}
