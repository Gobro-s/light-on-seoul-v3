"use client";
import { useEffect, useState } from "react";
import { CouponTicket, Tag } from "@/shared/ui";
import { scanTime } from "@/shared/demo/scan";
import type { Shop, Surface } from "../model/types";
import s from "./coupon.module.css";

/** 방문 확인 쿠폰(QR 스캔 시각)과 그 쿠폰을 쓸 수 있는 가까운 가게. 보여 주기만 한다: 손님이 사장님께 화면을 보여 주면 가게가 알아서 할인한다(받기·사용 기록 없음). */
export function ShopCoupons({ surface, shops }: { surface: Surface; shops: Shop[] }) {
  const where = `${surface.alley} 빛의 길 ${surface.seq}번째${surface.artwork ? ` · ${surface.artwork.title}` : ""}`;
  const [scanAt, setScanAt] = useState<Date | null>(null);

  useEffect(() => {
    setScanAt(scanTime(String(surface.id))); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽힌다
  }, [surface.id]);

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
        <p className={s.muted}>걸어서 5분 안, 지금 문 연 가게입니다. 사장님께 위 쿠폰을 보여 주세요.</p>
        <ul className={s.shopList}>
          {shops.map(shop => (
            <li key={shop.id} className={s.shop}>
              <div className={s.shopInfo}>
                <p className={s.shopName}>
                  {shop.name} {shop.voucher && <Tag tone="muted">달빛상품권</Tag>}
                </p>
                <p className={s.discount}>{shop.discount}</p>
                <p className={s.muted}>걸어서 {shop.minutes}분</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
